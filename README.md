# ThreadHub

A React and TypeScript portfolio demo of a Reddit-style discussion, with nested replies, branch collapse, and create, edit, and delete actions.

## Run the demo

```sh
cd client
npm ci
npm run dev-server
```

To build the static site, run `npm run build-prod` from `client`. The output is `client/prod`. For a Netlify project connected to this repo, use `client` as the base directory, `npm run build-prod` as the build command, and `prod` as the publish directory.

## Behavior

- A bundled movie discussion is available without an account or API.
- Your new comments and replies are saved only in the current browser. Other visitors cannot see them. When browser storage is unavailable, posting still works until the page reloads.
- Replies can nest four levels below the root. Deleting your own comment leaves a placeholder only when needed to preserve its replies.
- The display groups comments by parent once each time the list changes, instead of traversing the entire comment tree for every rendered reply.
- The archived comment and server components are not imported by the public demo.

## Tests

Run `npm test -- --runInBand` from `client`.
