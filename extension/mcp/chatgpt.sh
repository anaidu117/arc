#!/bin/bash
# Start Arc's private ChatGPT connection. Credentials live only for this run.
set -eu
umask 077
here=$(cd "$(dirname "$0")" && pwd)
client=$(command -v tunnel-client || echo "$HOME/.local/bin/tunnel-client")
if [[ ! -x "$client" ]]; then
  echo 'Install tunnel-client from https://github.com/openai/tunnel-client/releases/latest'
  exit 1
fi
if [[ ! -f "${ARC_POOL_DIR:-$HOME/.arc-pool}/pool.json" ]]; then
  echo 'Enable Share With MCP in Arc under Your Profile. If prompted, run the bridge installer first.'
  exit 1
fi
profile=$(mktemp -d)
trap 'rm -f "$profile/arc.yaml"; rmdir "$profile"' EXIT
echo 'Create or select an Arc tunnel for your ChatGPT workspace at https://platform.openai.com/settings/organization/tunnels'
read -r -p 'Tunnel ID: ' tunnel
[[ "$tunnel" =~ ^tunnel_[a-zA-Z0-9_-]+$ ]] || { echo 'Expected a tunnel ID beginning with tunnel_'; exit 1; }
args=(--profile-dir "$profile" --profile arc)
"$client" init "${args[@]}" --tunnel-id "$tunnel" --health-listen-addr 127.0.0.1:0 \
  --mcp-command "\"$(command -v node)\" \"$here/server.js\" --chatgpt"
if [[ -z "${CONTROL_PLANE_API_KEY:-}" ]]; then
  read -rs -p 'OpenAI runtime key with Tunnels Read + Use (hidden): ' CONTROL_PLANE_API_KEY
  echo
fi
export CONTROL_PLANE_API_KEY
"$client" doctor "${args[@]}"
echo 'Keep this running. In ChatGPT Plugins add a custom MCP server, select Tunnel and choose the Arc tunnel. Ctrl-C stops sharing with ChatGPT.'
"$client" run "${args[@]}"
