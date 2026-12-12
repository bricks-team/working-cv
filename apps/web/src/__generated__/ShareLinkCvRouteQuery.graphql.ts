/**
 * @generated SignedSource<<f5096047bfd37f88b3d391ff48af9ddd>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ShareLinkCvRouteQuery$variables = {
  token: string;
};
export type ShareLinkCvRouteQuery$data = {
  readonly cvByShareToken: {
    readonly avatarUrl: string | null | undefined;
    readonly publicSnapshot: {
      readonly payload: string;
    } | null | undefined;
    readonly username: string | null | undefined;
  } | null | undefined;
};
export type ShareLinkCvRouteQuery = {
  response: ShareLinkCvRouteQuery$data;
  variables: ShareLinkCvRouteQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "token"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "token",
    "variableName": "token"
  }
],
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "avatarUrl",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "username",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "concreteType": "PublicCv",
  "kind": "LinkedField",
  "name": "publicSnapshot",
  "plural": false,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "payload",
      "storageKey": null
    }
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": {
      "throwOnFieldError": true
    },
    "name": "ShareLinkCvRouteQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "Cv",
        "kind": "LinkedField",
        "name": "cvByShareToken",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/)
        ],
        "storageKey": null
      }
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "ShareLinkCvRouteQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "Cv",
        "kind": "LinkedField",
        "name": "cvByShareToken",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "id",
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "0df5e8cf362a85a7a441c7e9ea8a5c1f",
    "id": null,
    "metadata": {},
    "name": "ShareLinkCvRouteQuery",
    "operationKind": "query",
    "text": "query ShareLinkCvRouteQuery(\n  $token: String!\n) {\n  cvByShareToken(token: $token) {\n    avatarUrl\n    username\n    publicSnapshot {\n      payload\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "fff75566c42ad2ee8f29f2fd39b1e5f2";

export default node;
