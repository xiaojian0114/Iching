# -*- coding: utf-8 -*-
"""联网搜索路由 - 用于验证和查询卦辞爻辞相关内容"""

import urllib.parse
import urllib.request
import json
from fastapi import APIRouter

router = APIRouter(prefix="/api/search", tags=["search"])


@router.get("/validate")
async def validate_hexagram_text(hexagram_name: str):
    """验证卦辞内容 - 使用百度百科API搜索"""
    query = f"周易 {hexagram_name}卦 卦辞 爻辞"
    results = await _search_baidu_baike(query)
    return {"query": query, "results": results}


@router.get("/context")
async def search_context(keyword: str):
    """搜索易学相关背景知识"""
    query = f"周易 易经 {keyword}"
    results = await _search_baidu_baike(query)
    return {"query": query, "results": results}


@router.get("/interpretation")
async def search_interpretation(hexagram_name: str, line_text: str = ""):
    """搜索卦/爻的解读"""
    query = f"周易 {hexagram_name}卦"
    if line_text:
        query += f" {line_text}"
    query += " 解读 白话"
    results = await _search_baidu_baike(query)
    return {"query": query, "results": results}


async def _search_baidu_baike(query: str, count: int = 5):
    """使用百度搜索获取相关内容摘要"""
    encoded_query = urllib.parse.quote(query)
    url = f"https://baike.baidu.com/api/quicksearch?word={encoded_query}&limit={count}"

    try:
        req = urllib.request.Request(url, headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        })
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            results = []
            if isinstance(data, dict) and "data" in data:
                for item in data["data"][:count]:
                    results.append({
                        "title": item.get("title", ""),
                        "abstract": item.get("abstract", ""),
                        "url": item.get("url", "")
                    })
            return results
    except Exception as e:
        # 备用：返回搜索链接
        return [{
            "title": f"搜索: {query}",
            "abstract": "联网搜索暂不可用，请点击链接手动查看",
            "url": f"https://www.baidu.com/s?wd={encoded_query}"
        }]


@router.get("/duckduckgo")
async def search_duckduckgo(query: str):
    """使用 DuckDuckGo Instant Answer API 搜索"""
    encoded_query = urllib.parse.quote(query)
    url = f"https://api.duckduckgo.com/?q={encoded_query}&format=json&no_html=1&no_redirect=1"

    try:
        req = urllib.request.Request(url, headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        })
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            results = []
            if data.get("AbstractText"):
                results.append({
                    "title": data.get("Heading", ""),
                    "abstract": data.get("AbstractText", ""),
                    "url": data.get("AbstractURL", "")
                })
            for topic in data.get("RelatedTopics", [])[:5]:
                if isinstance(topic, dict) and topic.get("Text"):
                    results.append({
                        "title": topic.get("Text", "")[:50],
                        "abstract": topic.get("Text", ""),
                        "url": topic.get("FirstURL", "")
                    })
            return {"query": query, "results": results}
    except Exception as e:
        return {"query": query, "results": [], "error": str(e)}
