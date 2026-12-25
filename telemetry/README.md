# 사용 통계 서버

Datapack TextER가 보내는 [사용 통계](../README.md#사용-통계)를 받는 Cloudflare Worker입니다. 보고는 D1 데이터베이스에 있는 그날의 합계에 더하고 버립니다. 합계는 1년이 지나면 매일 한 번 도는 작업이 지웁니다.

## 올리기

[Node.js](https://nodejs.org)와 [Cloudflare 계정](https://dash.cloudflare.com/sign-up)이 필요합니다. 이 폴더에서 차례로 실행하세요. Windows PowerShell에서는 `npx` 대신 `npx.cmd`를 씁니다.

```bash
npx wrangler@4 login
```

```bash
npx wrangler@4 deploy
```

데이터베이스는 처음 올릴 때 만들어집니다. `workers.dev` 하위 도메인을 물으면, 확장의 코드에 공개되므로 본명이 들어가지 않은 이름을 고르세요. 끝나면 `https://datapack-texter-usage.….workers.dev` 주소가 나옵니다.

```bash
npx wrangler@4 secret put STATS_KEY
```

통계 페이지의 비밀번호를 정합니다. 길고 다른 곳에 쓰지 않는 것으로 하세요.

그다음 `src/usage/feature.ts`의 `SERVER`에 주소를 넣고 확장을 배포합니다. `SERVER`가 비어 있으면 확장은 아무것도 세거나 보내지 않습니다.

서버 코드를 고친 뒤에는 `deploy`만 다시 실행하면 됩니다. 데이터와 비밀번호는 그대로 남습니다.

## 보기

주소를 브라우저에서 열고, 사용자 이름은 아무거나, 비밀번호는 `STATS_KEY`를 입력합니다.

## 알아둘 점

- 주소가 공개되어 있어 누구나 가짜 보고를 보낼 수 있습니다. 형식이 맞는 것만 받고 한 주소에서 1분에 20건까지만 받지만, 숫자는 참고용입니다.
- "보고"는 사용자 수가 아니라, 동의한 컴퓨터에서 쓴 날마다 1건입니다.
