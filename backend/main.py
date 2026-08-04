# -*- coding: utf-8 -*-
"""易经64卦学习工具 - 后端主入口"""

import os
import sys

# 确保能找到 data 模块
sys.path.insert(0, os.path.dirname(__file__))

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from database import get_db, init_db, hexagram_row_to_dict
from data.hexagrams_data import (
    HEXAGRAMS, TRIGRAMS,
    get_changed_hexagram, find_hexagram_by_binary,
    get_cuogua, get_zonggua, get_hugua
)
from data.knowledge import (
    TRIGRAM_DETAILS, LINE_POSITION_MEANINGS,
    YIN_YANG_INFO, LEARNING_STEPS, HEXAGRAM_GROUPS
)
from data.vernacular import VERNACULAR, CLASSIC_EXAMPLES
from routers.search import router as search_router

app = FastAPI(title="易经64卦学习工具", version="1.0.0")

# CORS - 允许前端跨域
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册搜索路由
app.include_router(search_router)


@app.on_event("startup")
def startup():
    init_db()


# ========== 基础数据接口 ==========

@app.get("/api/trigrams")
def get_trigrams():
    """获取八卦基础信息"""
    return TRIGRAMS


# ========== 卦象数据接口 ==========

@app.get("/api/hexagrams")
def list_hexagrams():
    """获取全部64卦列表"""
    return [{"id": h["id"], "name": h["name"], "pinyin": h["pinyin"],
             "binary": h["binary"]} for h in HEXAGRAMS]


@app.get("/api/hexagrams/{hexagram_id}")
def get_hexagram(hexagram_id: int):
    """获取单个卦的详细信息"""
    conn = get_db()
    row = conn.execute("SELECT * FROM hexagrams WHERE id = ?", (hexagram_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="卦不存在")
    return hexagram_row_to_dict(row)


@app.get("/api/hexagrams/name/{name}")
def get_hexagram_by_name(name: str):
    """按名称获取卦"""
    conn = get_db()
    row = conn.execute("SELECT * FROM hexagrams WHERE name = ?", (name,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail=f"未找到卦: {name}")
    return hexagram_row_to_dict(row)


# ========== 变卦计算 ==========

class DivinationRequest(BaseModel):
    """占卜请求 - 6个爻从下到上，1=阳 0=阴"""
    lines: list  # [0,1,1,1,1,1] 表示初爻阴、其余阳
    changing_lines: list  # 变爻位置 [0,2] 表示初爻和三爻变


@app.post("/api/divine")
def divine(req: DivinationRequest):
    """占卜：根据原始爻和变爻，返回本卦和变卦"""
    if len(req.lines) != 6:
        raise HTTPException(status_code=400, detail="需要6个爻")

    # 构建本卦binary（从下到上）
    original_binary = ''.join(str(l) for l in req.lines)
    original_id = find_hexagram_by_binary(original_binary)

    if original_id is None:
        raise HTTPException(status_code=400, detail="无效的卦象")

    # 获取本卦详情
    conn = get_db()
    original_row = conn.execute(
        "SELECT * FROM hexagrams WHERE id = ?", (original_id,)
    ).fetchone()

    # 计算变卦
    changed_binary = get_changed_hexagram(original_binary, req.changing_lines)
    changed_id = find_hexagram_by_binary(changed_binary)

    changed_row = None
    if changed_id:
        changed_row = conn.execute(
            "SELECT * FROM hexagrams WHERE id = ?", (changed_id,)
        ).fetchone()
    conn.close()

    result = {
        "original": hexagram_row_to_dict(original_row),
        "changing_lines": req.changing_lines,
        "changed": hexagram_row_to_dict(changed_row) if changed_row else None,
    }

    # 保存学习记录
    _log_study(original_id, "divine", f"变爻位置: {req.changing_lines}")
    if changed_id:
        _log_study(changed_id, "divine_changed", "")

    return result


# ========== 变卦推演 ==========

@app.get("/api/hexagrams/{hexagram_id}/changes")
def get_all_changes(hexagram_id: int):
    """获取一个卦的所有可能变卦（每个爻单独变，共6种）"""
    conn = get_db()
    row = conn.execute("SELECT * FROM hexagrams WHERE id = ?", (hexagram_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="卦不存在")

    binary = row["binary"]
    changes = []
    for i in range(6):
        changed_binary = get_changed_hexagram(binary, [i])
        changed_id = find_hexagram_by_binary(changed_binary)
        if changed_id:
            conn2 = get_db()
            changed_row = conn2.execute(
                "SELECT * FROM hexagrams WHERE id = ?", (changed_id,)
            ).fetchone()
            conn2.close()
            changes.append({
                "changing_line": i,
                "changed_hexagram": hexagram_row_to_dict(changed_row)
            })
    return {"original": hexagram_row_to_dict(row), "changes": changes}


# ========== 学习记录 ==========

@app.get("/api/study/log")
def get_study_log(limit: int = 20):
    """获取学习记录"""
    conn = get_db()
    rows = conn.execute(
        """SELECT s.*, h.name as hexagram_name FROM study_log s
           JOIN hexagrams h ON s.hexagram_id = h.id
           ORDER BY s.created_at DESC LIMIT ?""",
        (limit,)
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.post("/api/study/log")
def add_study_log(hexagram_id: int, action: str = "view", detail: str = ""):
    """记录学习行为"""
    _log_study(hexagram_id, action, detail)
    return {"status": "ok"}


def _log_study(hexagram_id: int, action: str, detail: str):
    conn = get_db()
    conn.execute(
        "INSERT INTO study_log (hexagram_id, action, detail) VALUES (?, ?, ?)",
        (hexagram_id, action, detail)
    )
    conn.commit()
    conn.close()


# ========== 知识库接口 ==========

@app.get("/api/knowledge/yin-yang")
def get_yin_yang():
    """阴阳爻知识"""
    return YIN_YANG_INFO


@app.get("/api/knowledge/trigrams")
def get_trigram_details():
    """八卦详解"""
    return TRIGRAM_DETAILS


@app.get("/api/knowledge/trigrams/{name}")
def get_trigram_detail(name: str):
    """单个八卦详解"""
    if name not in TRIGRAM_DETAILS:
        raise HTTPException(status_code=404, detail=f"未知八卦: {name}")
    return TRIGRAM_DETAILS[name]


@app.get("/api/knowledge/line-positions")
def get_line_positions():
    """爻位含义"""
    return LINE_POSITION_MEANINGS


@app.get("/api/knowledge/steps")
def get_learning_steps():
    """学习步骤"""
    return LEARNING_STEPS


@app.get("/api/knowledge/steps/{step}")
def get_learning_step(step: int):
    """单个学习步骤"""
    for s in LEARNING_STEPS:
        if s["step"] == step:
            return s
    raise HTTPException(status_code=404, detail=f"步骤 {step} 不存在")


@app.get("/api/knowledge/groups")
def get_hexagram_groups():
    """卦序分组（上经/下经）"""
    return HEXAGRAM_GROUPS


@app.get("/api/hexagrams/{hexagram_id}/interpret")
def get_hexagram_interpretation(hexagram_id: int):
    """卦象解读：结合爻位、上下卦、卦辞给出结构化解读"""
    conn = get_db()
    row = conn.execute("SELECT * FROM hexagrams WHERE id = ?", (hexagram_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="卦不存在")

    h = hexagram_row_to_dict(row)
    binary = h["binary"]

    # 爻位分析
    lines_analysis = []
    for i in range(6):
        val = int(binary[i])
        pos = LINE_POSITION_MEANINGS[i]
        yao_name = f"{'九' if val == 1 else '六'}{['初','二','三','四','五','上'][i]}"
        is_yang = val == 1
        # 中正分析
        is_center = i in (1, 4)  # 二五为中
        is_correct = (i % 2 == 0 and is_yang) or (i % 2 == 1 and not is_yang)  # 初三五为阳位，二四上为阴位
        position_note = ""
        if is_center and is_correct:
            position_note = "得中得正，大吉之位"
        elif is_center:
            position_note = "得中但不当位"
        elif is_correct:
            position_note = "当位但不中"
        else:
            position_note = "不中不正"

        lines_analysis.append({
            "index": i,
            "name": yao_name,
            "is_yang": is_yang,
            "position": pos["position"],
            "level": pos["level"],
            "position_meaning": pos["meaning"],
            "is_center": is_center,
            "is_correct": is_correct,
            "position_note": position_note,
            "text": h["line_texts"][i],
        })

    # 上下卦分析
    upper = TRIGRAM_DETAILS.get(h["upper_trigram"], {})
    lower = TRIGRAM_DETAILS.get(h["lower_trigram"], {})

    # 卦辞关键词解析
    judgment = h["judgment"]
    keywords = []
    if "元" in judgment: keywords.append({"word": "元", "meaning": "大、始，事物的开端"})
    if "亨" in judgment: keywords.append({"word": "亨", "meaning": "通达、顺利"})
    if "利" in judgment: keywords.append({"word": "利", "meaning": "适宜、有利"})
    if "贞" in judgment: keywords.append({"word": "贞", "meaning": "正、固，坚守正道"})
    if "吉" in judgment: keywords.append({"word": "吉", "meaning": "吉利、好运"})
    if "凶" in judgment: keywords.append({"word": "凶", "meaning": "凶险、不利"})
    if "厉" in judgment: keywords.append({"word": "厉", "meaning": "危险、需警惕"})
    if "吝" in judgment: keywords.append({"word": "吝", "meaning": "遗憾、小有困难"})
    if "悔" in judgment: keywords.append({"word": "悔", "meaning": "懊悔、忧患"})
    if "咎" in judgment: keywords.append({"word": "咎", "meaning": "过失、灾祸"})

    return {
        "hexagram": h,
        "upper_trigram_detail": upper,
        "lower_trigram_detail": lower,
        "lines_analysis": lines_analysis,
        "judgment_keywords": keywords,
        "summary": _build_summary(h, upper, lower, lines_analysis),
    }


def _build_summary(h, upper, lower, lines_analysis):
    """生成结构化解读摘要"""
    parts = []
    parts.append(f"【{h['name']}卦】由下卦{lower.get('name','?')}({lower.get('nature','?')})和上卦{upper.get('name','?')}({upper.get('nature','?')})组成。")
    parts.append(f"{lower.get('description','')} 上卦{upper.get('description','')}")
    # 中正爻
    good = [la for la in lines_analysis if la["is_center"] and la["is_correct"]]
    if good:
        names = "、".join(g["name"] for g in good)
        parts.append(f"其中{names}得中得正，是本卦的关键爻。")
    # 卦辞总评
    j = h["judgment"]
    if "元亨利贞" in j:
        parts.append("卦辞含'元亨利贞'四德，为至吉之卦。")
    elif "吉" in j and "凶" not in j:
        parts.append("卦辞总体吉利。")
    elif "凶" in j:
        parts.append("卦辞含凶险之辞，需谨慎。")
    return "".join(parts)


# ========== 白话翻译 ==========

@app.get("/api/hexagrams/{hexagram_id}/vernacular")
def get_vernacular(hexagram_id: int):
    """获取卦的白话翻译"""
    if hexagram_id not in VERNACULAR:
        raise HTTPException(status_code=404, detail="无白话翻译")
    return VERNACULAR[hexagram_id]


# ========== 错卦/综卦/互卦 ==========

@app.get("/api/hexagrams/{hexagram_id}/relations")
def get_hexagram_relations(hexagram_id: int):
    """获取错卦、综卦、互卦"""
    conn = get_db()
    row = conn.execute("SELECT * FROM hexagrams WHERE id = ?", (hexagram_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="卦不存在")

    h = hexagram_row_to_dict(row)
    binary = h["binary"]

    # 错卦
    cuo_binary = get_cuogua(binary)
    cuo_id = find_hexagram_by_binary(cuo_binary)
    # 综卦
    zong_binary = get_zonggua(binary)
    zong_id = find_hexagram_by_binary(zong_binary)
    # 互卦
    hu_binary = get_hugua(binary)
    hu_id = find_hexagram_by_binary(hu_binary)

    result = {"original": h}

    for label, bid in [("cuogua", cuo_id), ("zonggua", zong_id), ("hugua", hu_id)]:
        if bid:
            conn2 = get_db()
            r = conn2.execute("SELECT * FROM hexagrams WHERE id = ?", (bid,)).fetchone()
            conn2.close()
            result[label] = hexagram_row_to_dict(r) if r else None
        else:
            result[label] = None

    return result


# ========== 经典卜例 ==========

@app.get("/api/examples")
def list_examples():
    """获取全部经典卜例"""
    return CLASSIC_EXAMPLES


@app.get("/api/examples/{example_id}")
def get_example(example_id: int):
    """获取单个经典卜例"""
    for e in CLASSIC_EXAMPLES:
        if e["id"] == example_id:
            return e
    raise HTTPException(status_code=404, detail="卜例不存在")


@app.get("/api/hexagrams/{hexagram_id}/examples")
def get_hexagram_examples(hexagram_id: int):
    """获取与某卦相关的经典卜例"""
    return [e for e in CLASSIC_EXAMPLES if e["hexagram_id"] == hexagram_id]


# ========== 每日一卦 ==========

@app.get("/api/daily")
def get_daily_hexagram():
    """根据日期生成每日一卦"""
    import datetime
    today = datetime.date.today()
    # 用日期取模64，从1开始
    day_num = today.toordinal()
    hexagram_id = ((day_num * 7 + 13) % 64) + 1  # 加点偏移让分布更均匀

    conn = get_db()
    row = conn.execute("SELECT * FROM hexagrams WHERE id = ?", (hexagram_id,)).fetchone()
    conn.close()

    vernacular = VERNACULAR.get(hexagram_id, {})
    return {
        "date": today.isoformat(),
        "hexagram": hexagram_row_to_dict(row) if row else None,
        "vernacular": vernacular,
    }


# ========== 学习进度 ==========

@app.get("/api/study/progress")
def get_study_progress():
    """获取学习进度统计"""
    conn = get_db()
    # 查看过的卦
    viewed = conn.execute(
        "SELECT DISTINCT hexagram_id FROM study_log WHERE action = 'view'"
    ).fetchall()
    viewed_ids = [r["hexagram_id"] for r in viewed]
    # 占卜过的卦
    divined = conn.execute(
        "SELECT DISTINCT hexagram_id FROM study_log WHERE action = 'divine'"
    ).fetchall()
    divined_ids = [r["hexagram_id"] for r in divined]
    # 总记录数
    total_logs = conn.execute("SELECT COUNT(*) as c FROM study_log").fetchone()["c"]
    conn.close()

    return {
        "viewed_count": len(viewed_ids),
        "viewed_ids": viewed_ids,
        "divined_count": len(divined_ids),
        "divined_ids": divined_ids,
        "total_hexagrams": 64,
        "progress_percent": round(len(viewed_ids) / 64 * 100, 1),
        "total_logs": total_logs,
    }


# ========== 测验模式 ==========

import random as _random

@app.get("/api/quiz")
def get_quiz():
    """生成一个测验题目：看卦象猜卦名"""
    target = _random.choice(HEXAGRAMS)
    # 生成3个干扰选项
    others = [h for h in HEXAGRAMS if h["id"] != target["id"]]
    distractors = _random.sample(others, 3)
    options = [target["name"]] + [d["name"] for d in distractors]
    _random.shuffle(options)

    return {
        "type": "guess_name",
        "binary": target["binary"],
        "answer_id": target["id"],
        "answer_name": target["name"],
        "options": options,
    }


@app.get("/api/quiz/reverse")
def get_quiz_reverse():
    """反向测验：看卦名猜卦象"""
    target = _random.choice(HEXAGRAMS)
    others = [h for h in HEXAGRAMS if h["id"] != target["id"]]
    distractors = _random.sample(others, 3)
    options = [target["binary"]] + [d["binary"] for d in distractors]
    _random.shuffle(options)

    return {
        "type": "guess_binary",
        "name": target["name"],
        "answer_id": target["id"],
        "answer_binary": target["binary"],
        "options": options,
    }


# ========== 占卜历史 ==========

class DivinationHistoryRequest(BaseModel):
    original_id: int
    changed_id: int | None = None
    lines: list
    changing_lines: list
    question: str = ""


@app.post("/api/divination/history")
def save_divination_history(req: DivinationHistoryRequest):
    """保存占卜历史"""
    import json
    conn = get_db()
    conn.execute(
        """INSERT INTO divination_history
           (original_id, changed_id, lines, changing_lines, question)
           VALUES (?, ?, ?, ?, ?)""",
        (req.original_id, req.changed_id,
         json.dumps(req.lines), json.dumps(req.changing_lines),
         req.question)
    )
    conn.commit()
    conn.close()
    return {"status": "ok"}


@app.get("/api/divination/history")
def list_divination_history(limit: int = 50):
    """获取占卜历史列表"""
    conn = get_db()
    rows = conn.execute(
        """SELECT d.*, h1.name as original_name, h2.name as changed_name
           FROM divination_history d
           LEFT JOIN hexagrams h1 ON d.original_id = h1.id
           LEFT JOIN hexagrams h2 ON d.changed_id = h2.id
           ORDER BY d.created_at DESC LIMIT ?""",
        (limit,)
    ).fetchall()
    conn.close()
    import json
    result = []
    for r in rows:
        d = dict(r)
        d["lines"] = json.loads(d["lines"])
        d["changing_lines"] = json.loads(d["changing_lines"])
        result.append(d)
    return result


@app.delete("/api/divination/history/{record_id}")
def delete_divination_history(record_id: int):
    """删除一条占卜历史"""
    conn = get_db()
    conn.execute("DELETE FROM divination_history WHERE id = ?", (record_id,))
    conn.commit()
    conn.close()
    return {"status": "ok"}


# ========== 个人笔记 ==========

@app.get("/api/notes/{hexagram_id}")
def get_note(hexagram_id: int):
    """获取某卦的笔记"""
    conn = get_db()
    row = conn.execute(
        "SELECT * FROM notes WHERE hexagram_id = ? ORDER BY updated_at DESC LIMIT 1",
        (hexagram_id,)
    ).fetchone()
    conn.close()
    if not row:
        return {"hexagram_id": hexagram_id, "content": ""}
    return dict(row)


class NoteRequest(BaseModel):
    content: str = ""


@app.post("/api/notes/{hexagram_id}")
def save_note(hexagram_id: int, req: NoteRequest):
    """保存/更新某卦的笔记（使用 request body 避免中文被截断）"""
    conn = get_db()
    existing = conn.execute(
        "SELECT id FROM notes WHERE hexagram_id = ?", (hexagram_id,)
    ).fetchone()
    if existing:
        conn.execute(
            "UPDATE notes SET content = ?, updated_at = CURRENT_TIMESTAMP WHERE hexagram_id = ?",
            (req.content, hexagram_id)
        )
    else:
        conn.execute(
            "INSERT INTO notes (hexagram_id, content) VALUES (?, ?)",
            (hexagram_id, req.content)
        )
    conn.commit()
    conn.close()
    return {"status": "ok"}


@app.get("/api/notes")
def list_all_notes():
    """获取所有有笔记的卦"""
    conn = get_db()
    rows = conn.execute(
        """SELECT n.*, h.name as hexagram_name FROM notes n
           JOIN hexagrams h ON n.hexagram_id = h.id
           ORDER BY n.updated_at DESC"""
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.delete("/api/notes/{hexagram_id}")
def delete_note(hexagram_id: int):
    """删除某卦的笔记"""
    conn = get_db()
    conn.execute("DELETE FROM notes WHERE hexagram_id = ?", (hexagram_id,))
    conn.commit()
    conn.close()
    return {"status": "ok"}


# ========== 卦象搜索 ==========

@app.get("/api/search/hexagrams")
def search_hexagrams(q: str):
    """搜索卦名、卦辞、爻辞"""
    if not q or not q.strip():
        raise HTTPException(status_code=400, detail="搜索内容不能为空")
    keyword = f"%{q.strip()}%"
    conn = get_db()
    rows = conn.execute(
        """SELECT id, name, pinyin, binary, judgment, image,
                  line1, line2, line3, line4, line5, line6
           FROM hexagrams
           WHERE name LIKE ? OR pinyin LIKE ? OR judgment LIKE ?
              OR image LIKE ? OR line1 LIKE ? OR line2 LIKE ?
              OR line3 LIKE ? OR line4 LIKE ? OR line5 LIKE ? OR line6 LIKE ?
           ORDER BY id""",
        (keyword,) * 10
    ).fetchall()
    conn.close()

    results = []
    for r in rows:
        d = dict(r)
        # 标记匹配类型
        matched = []
        if q.strip() in d.get("name", ""): matched.append("卦名")
        if q.strip() in d.get("judgment", ""): matched.append("卦辞")
        if q.strip() in d.get("image", ""): matched.append("象传")
        for i in range(1, 7):
            if q.strip() in d.get(f"line{i}", ""): matched.append(f"爻辞{i}")
        d["matched"] = matched
        results.append(d)
    return {"query": q, "count": len(results), "results": results}


# ========== 健康检查 ==========

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "iching-backend"}


if __name__ == "__main__":
    import uvicorn
    init_db()
    uvicorn.run(app, host="127.0.0.1", port=8000)

