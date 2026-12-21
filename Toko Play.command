#!/bin/zsh
cd "${0:A:h}" || exit 1
if ! command -v node >/dev/null; then
  export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
  if ! command -v node >/dev/null && [[ -s "$HOME/.nvm/nvm.sh" ]]; then
    source "$HOME/.nvm/nvm.sh"
  fi
fi
if ! command -v node >/dev/null; then
  echo "Node.js gerekli. https://nodejs.org/"
  exit 1
fi
exec node tools/serve.mjs --play 0
