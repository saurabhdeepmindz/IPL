#!/bin/bash
# Starts the test environment the way the gates need it: the two APIs in test mode and exactly ONE mail worker with the retry settings.
# Run from backend/ after `npm run build:all`:   bash tests/preflight/start-test-environment.sh [log folder]
# It stops any API on 3100 and 3200 and every mail worker first, so an old worker can never take retry jobs (DEF-ENV-002, DEF-ENV-004).
LOG="${1:-/tmp}"
for p in 3100 3200; do pid=$(netstat -ano | grep -E "0.0.0.0:$p .*LISTENING" | awk '{print $5}' | head -1); [ -n "$pid" ] && taskkill //PID $pid //F > /dev/null 2>&1; done
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { \$_.CommandLine -like '*background-worker*' } | ForEach-Object { Stop-Process -Id \$_.ProcessId -Force }" > /dev/null 2>&1
docker exec backend-redis-1 sh -c "redis-cli --scan --pattern '*rl:*' | xargs -r redis-cli del" > /dev/null 2>&1
MAIL="MAIL_TRANSPORT=smtp SMTP_HOST=localhost SMTP_PORT=1025 MAIL_RETRY_DELAYS_MS=1000,1000,1000"
LIMITS="SETTING_SIGNIN_LIMITPERADDRESS=10000 SETTING_SIGNIN_LIMITPERCODE=1000"
env APP_ENV=test $MAIL $LIMITS APP_PORT=3100 CORS_ORIGINS=http://localhost:3001 nohup node dist/apps/ams-apis/apps/ams-apis/src/main.js > "$LOG/api_stdout.log" 2> "$LOG/api_stderr.log" &
env APP_ENV=test $MAIL $LIMITS AUTH_PORT=3200 CORS_ORIGINS=http://localhost:3001 SETTING_PASSWORD_RESETLIMITPERADDRESS=10000 IDP_STUB_ACCOUNT=ok-10001 nohup node dist/apps/auth-apis/apps/auth-apis/src/main.js > "$LOG/auth_stdout.log" 2> "$LOG/auth_stderr.log" &
env APP_ENV=test $MAIL nohup node dist/apps/background-worker/apps/background-worker/src/main.js > "$LOG/worker_stdout.log" 2> "$LOG/worker_stderr.log" &
for i in $(seq 1 60); do curl -s -o /dev/null http://localhost:3100/api/v1/health && curl -s -o /dev/null http://localhost:3200/api/v1/health && break; sleep 2; done
echo "test environment up after $((i*2))s"
