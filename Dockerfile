FROM docker.io/oven/bun:1.4.5-debian@sha256:3dddea58e1f8f2240eca906b023fedb944f9a8352515a35309fd0c879fe00aaa AS builder
WORKDIR /build
COPY package.json bun.lock tsconfig.json .secretlintrc.json LICENSE NOTICE THIRD_PARTY_NOTICES ./
COPY apps ./apps
COPY packages ./packages
COPY patches ./patches
COPY tooling ./tooling
COPY documentation ./documentation
COPY docs/review/images ./docs/review/images
COPY testing/package.json ./testing/package.json
RUN bun install --frozen-lockfile --ignore-scripts \
  && bun run build \
  && bun run pack:preview

FROM docker.io/oven/bun:1.4.5-debian@sha256:3dddea58e1f8f2240eca906b023fedb944f9a8352515a35309fd0c879fe00aaa
WORKDIR /app
COPY --from=builder --chown=bun:bun /build/dist/plugin/main.js /build/dist/plugin/documentation.json /build/LICENSE /build/NOTICE /build/THIRD_PARTY_NOTICES /app/
COPY --chown=bun:bun docker/start.mjs /app/docker-start.mjs
RUN mkdir -p /state && chown bun:bun /state
USER bun
EXPOSE 7733
ENTRYPOINT ["bun", "/app/main.js"]
