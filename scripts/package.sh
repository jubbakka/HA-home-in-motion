#!/bin/sh
# Builds dist/home_in_motion.zip, with the integration's files at the root of the archive (what HACS expects).
set -eu
cd "$(dirname "$0")/.."
rm -rf dist
mkdir dist
cd custom_components/home_in_motion
zip -qr -X ../../dist/home_in_motion.zip . -x '*__pycache__*' '*.pyc' '*.DS_Store'
cd ../../dist
unzip -tq home_in_motion.zip
