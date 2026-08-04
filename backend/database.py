# -*- coding: utf-8 -*-
"""SQLite 数据库初始化与数据填充"""

import sqlite3
import os
from data.hexagrams_data import HEXAGRAMS, TRIGRAMS

DB_PATH = os.path.join(os.path.dirname(__file__), "iching.db")


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """初始化数据库并填充数据"""
    conn = get_db()
    cursor = conn.cursor()

    # 八卦表
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS trigrams (
            name TEXT PRIMARY KEY,
            symbol TEXT NOT NULL,
            nature TEXT NOT NULL,
            attribute TEXT NOT NULL,
            binary TEXT NOT NULL
        )
    """)

    # 六十四卦表
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS hexagrams (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            pinyin TEXT,
            upper_trigram TEXT NOT NULL,
            lower_trigram TEXT NOT NULL,
            binary TEXT NOT NULL,
            judgment TEXT NOT NULL,
            image TEXT NOT NULL,
            line1 TEXT NOT NULL,
            line2 TEXT NOT NULL,
            line3 TEXT NOT NULL,
            line4 TEXT NOT NULL,
            line5 TEXT NOT NULL,
            line6 TEXT NOT NULL,
            FOREIGN KEY (upper_trigram) REFERENCES trigrams(name),
            FOREIGN KEY (lower_trigram) REFERENCES trigrams(name)
        )
    """)

    # 学习记录表
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS study_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            hexagram_id INTEGER NOT NULL,
            action TEXT NOT NULL,
            detail TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (hexagram_id) REFERENCES hexagrams(id)
        )
    """)

    # 占卜历史表
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS divination_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            original_id INTEGER NOT NULL,
            changed_id INTEGER,
            lines TEXT NOT NULL,
            changing_lines TEXT NOT NULL,
            question TEXT,
            note TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (original_id) REFERENCES hexagrams(id),
            FOREIGN KEY (changed_id) REFERENCES hexagrams(id)
        )
    """)

    # 个人笔记表
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            hexagram_id INTEGER NOT NULL,
            content TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (hexagram_id) REFERENCES hexagrams(id)
        )
    """)

    # 填充八卦
    for t in TRIGRAMS.values():
        cursor.execute("""
            INSERT OR REPLACE INTO trigrams (name, symbol, nature, attribute, binary)
            VALUES (?, ?, ?, ?, ?)
        """, (t["name"], t["symbol"], t["nature"], t["attribute"], t["binary"]))

    # 填充六十四卦
    for h in HEXAGRAMS:
        lines = h["line_texts"]
        cursor.execute("""
            INSERT OR REPLACE INTO hexagrams
            (id, name, pinyin, upper_trigram, lower_trigram, binary,
             judgment, image, line1, line2, line3, line4, line5, line6)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            h["id"], h["name"], h["pinyin"],
            h["upper_trigram"], h["lower_trigram"], h["binary"],
            h["judgment"], h["image"],
            lines[0], lines[1], lines[2], lines[3], lines[4], lines[5]
        ))

    conn.commit()
    conn.close()
    print(f"数据库初始化完成: {DB_PATH}")


def hexagram_row_to_dict(row):
    """把数据库行转换为字典"""
    return {
        "id": row["id"],
        "name": row["name"],
        "pinyin": row["pinyin"],
        "upper_trigram": row["upper_trigram"],
        "lower_trigram": row["lower_trigram"],
        "binary": row["binary"],
        "judgment": row["judgment"],
        "image": row["image"],
        "line_texts": [
            row["line1"], row["line2"], row["line3"],
            row["line4"], row["line5"], row["line6"]
        ]
    }


if __name__ == "__main__":
    init_db()
