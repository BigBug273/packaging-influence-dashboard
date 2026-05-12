#!/bin/bash
cd "$(dirname "$0")"
while true; do
    python3 server.py
    echo "Server crashed, restarting in 2s..." >&2
    sleep 2
done
