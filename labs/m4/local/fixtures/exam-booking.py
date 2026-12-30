"""Локальный журнал бронирований помещений."""

import argparse
import json
from pathlib import Path
import sys


def overlaps(start, end, booking):
    return start <= booking["end"] and booking["start"] <= end


def reserve(bookings, room, start, end):
    if not room.strip() or not 0 <= start < end <= 1440:
        raise ValueError("укажи комнату и допустимый диапазон времени")
    for item in bookings:
        if item["room"] == room and overlaps(start, end, item):
            raise ValueError("время уже занято")
    bookings.append({"room": room, "start": start, "end": end})


def read_bookings(path):
    if not path.exists():
        return []
    return json.loads(path.read_text(encoding="utf-8"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", type=Path, required=True, help="путь к учебному JSON-файлу")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("list", help="показать бронирования")
    add = commands.add_parser("add", help="добавить бронирование")
    add.add_argument("room")
    add.add_argument("start", type=int)
    add.add_argument("end", type=int)
    args = parser.parse_args()
    try:
        bookings = read_bookings(args.db)
        if args.command == "add":
            reserve(bookings, args.room, args.start, args.end)
            args.db.write_text(json.dumps(bookings, ensure_ascii=False) + "\n", encoding="utf-8")
        print(json.dumps(bookings, ensure_ascii=False))
    except (ValueError, OSError) as exc:
        print(f"Ошибка: {exc}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
