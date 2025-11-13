(() => {
  // node_modules/fivem-router/dist/network.js
  var SERVER_EVENT_LISTENER_NAME = "ride-app-event";
  var CLIENT_EVENT_LISTENER_NAME = "ride-app-response-event";
  var NUI_CALLBACK_REGISTER_NAME = "nui-callback-event";
  var CLIENT_CALLBACK_PREFIX = "__client__";
  var uuid = () => {
    return Date.now().toString(36) + Math.floor(
      Math.pow(10, 12) + Math.random() * 9 * Math.pow(10, 12)
    ).toString(36);
  };

  // node_modules/fivem-router/dist/client.js
  var responseHandlers = /* @__PURE__ */ new Map();
  var clientResponseHandlers = /* @__PURE__ */ new Map();
  var postHandler = (requestId, handler) => {
    responseHandlers.set(requestId, handler);
  };
  var post = async (path, data) => {
    const requestId = uuid();
    emitNet(SERVER_EVENT_LISTENER_NAME, {
      requestId,
      path,
      data
    });
    return new Promise((resolve) => {
      postHandler(requestId, resolve);
    });
  };
  var initHandlers = () => {
    onNet(CLIENT_EVENT_LISTENER_NAME, (eventData) => {
      if (!eventData.requestId) {
        return;
      }
      const handler = responseHandlers.get(eventData.requestId);
      if (!handler) {
        return;
      }
      handler(eventData);
      responseHandlers.delete(eventData.requestId);
    });
    RegisterNuiCallbackType(NUI_CALLBACK_REGISTER_NAME);
    on(
      `__cfx_nui:${NUI_CALLBACK_REGISTER_NAME}`,
      async (event, cb) => {
        if (event.path.startsWith(`/${CLIENT_CALLBACK_PREFIX}`)) {
          const clientHandler = clientResponseHandlers.get(
            event.path.replace(`/${CLIENT_CALLBACK_PREFIX}`, "")
          );
          if (!clientHandler) {
            return;
          }
          const result = await clientHandler(event.data);
          cb(result);
          return;
        }
        try {
          const response = await post(event.path, event.data ?? {});
          cb({ payload: response.data, status: response.status });
        } catch (e) {
          cb({ error: e.message });
        }
      }
    );
  };
  var Client = class {
    constructor() {
      initHandlers();
    }
    add(path, handler) {
      clientResponseHandlers.set(path, handler);
    }
  };

  // packages/client/client.ts
  var client = new Client();
  client.add("/api/hello", async () => {
    return { hello: "world" };
  });
  RegisterCommand(
    "app-debug",
    async () => {
      console.log("running app-debug");
      const res = await post("/debug");
      console.log(res);
    },
    false
  );
})();
