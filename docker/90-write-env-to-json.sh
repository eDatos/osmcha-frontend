#!/bin/sh

# Convert env to json and write out to overrides file
jq -n 'env | with_entries(select(.key | startswith("OSMCHA_")))' > /tmp/env.overrides.json
# Merge overrides and defaults together
cp /srv/www/env.json /tmp/env.default.json
jq -s '.[0] * .[1]' /tmp/env.default.json /tmp/env.overrides.json > /srv/www/env.json

# EDATOS-5941: pin relative URLs to the path prefix Traefik strips; rewrites the one <base> in place,
# so restarting the same container stays idempotent.
base_href="/${OSMCHA_BASE_PATH#/}"
base_href="${base_href%/}/"
sed -i "s|<base href=\"[^\"]*\">|<base href=\"${base_href}\">|" /srv/www/index.html
