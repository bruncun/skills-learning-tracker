# Gives Sentry the source maps, then removes them from what gets deployed.
# Does nothing without a token, and a failed upload never fails the build.
[ -n "$SENTRY_AUTH_TOKEN" ] || exit 0
sentry sourcemap upload bruno-cunha/skills-learning-tracker .next/static ||
  echo "Couldn't upload source maps; Sentry will show minified code for this build."
find .next/static -name '*.map' -delete
