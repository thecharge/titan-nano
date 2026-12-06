FROM docker.io/oven/bun:1.4.5-debian@sha256:3dddea58e1f8f2240eca906b023fedb944f9a8352515a35309fd0c879fe00aaa
WORKDIR /app
COPY --chown=bun:bun dist/plugin/main.js dist/plugin/documentation.json LICENSE NOTICE THIRD_PARTY_NOTICES /app/
USER bun
ENTRYPOINT ["bun", "/app/main.js"]
