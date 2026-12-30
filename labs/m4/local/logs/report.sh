#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 1 ] || [ ! -f "$1" ] || [ ! -r "$1" ]; then
    printf '%s\n' 'Использование: bash logs/report.sh ДОСТУПНЫЙ_ЛОГ' >&2
    exit 2
fi

# TODO: оставь записи ERROR, посчитай по компонентам и отсортируй.
