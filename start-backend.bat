@echo off
set PATH=C:\Users\18361\AppData\Local\Programs\Python\Python310;C:\Users\18361\AppData\Local\Programs\Python\Python310\Scripts;C:\Program Files\nodejs;C:\Windows\System32;C:\Windows
cd /d D:\7.30\iching-app\backend
C:\Users\18361\AppData\Local\Programs\Python\Python310\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
