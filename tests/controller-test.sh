#!/bin/sh
set -eu
binary=$1
test_root=${TMPDIR:-/tmp}/onekvm-pangolin-$$
trap 'rm -rf "$test_root"' EXIT HUP INT TERM
mkdir -p "$test_root/config" "$test_root/data" "$test_root/sockets"
export ONEKVM_EXTENSION_SOCKET="$test_root/sockets"
printf '%s\n' '{"service_enabled":true,"endpoint":"","newt_id":"","newt_secret":""}' >"$test_root/config/config.json"
run() { ONEKVM_EXTENSION_CONFIG="$test_root/config" ONEKVM_EXTENSION_DATA="$test_root/data" "$binary" --controller; }
printf '%s' '{"event":"enable","extension_id":"pangolin","enabled":true}' | run | grep -q '"type":"remove_all"'
printf '%s\n' '{"service_enabled":true,"endpoint":"https://pangolin.example.com","newt_id":"site1","newt_secret":"s3cret"}' >"$test_root/config/config.json"
printf '%s' '{"event":"enable","extension_id":"pangolin","enabled":true}' | run | grep -q '"name":"newt"'
printf '%s' '{"event":"disable","extension_id":"pangolin","enabled":false}' | run | grep -q '"type":"remove_all"'
printf '%s' '{"event":"invoke","extension_id":"pangolin","enabled":true,"method":"status"}' | run | grep -q '"ready":true'
if ONEKVM_EXTENSION_CONFIG="$test_root/config" "$binary" --health; then
  echo "configured service reported healthy without a client" >&2
  exit 1
fi
mkdir -p "$test_root/bin"
cp "$binary" "$test_root/bin/onekvm-pangolin-controller"
cat >"$test_root/bin/newt" <<'EOF'
#!/bin/sh
printf '%s\n' "$@" >"$ONEKVM_EXTENSION_DATA/args"
EOF
chmod 0755 "$test_root/bin/newt"
ONEKVM_EXTENSION_CONFIG="$test_root/config" ONEKVM_EXTENSION_DATA="$test_root/data" \
ONEKVM_NEWT="$test_root/bin/newt" \
    "$test_root/bin/onekvm-pangolin-controller" --run
grep -q -- "--config-file" "$test_root/data/args"
grep -q 'pangolin.example.com' "$test_root/sockets/generated/config.json"
grep -q '"id":"site1"' "$test_root/sockets/generated/config.json"
[ "$(stat -c '%a' "$test_root/sockets/generated/config.json")" = 600 ]
[ ! -e "$test_root/data/config.json" ]
