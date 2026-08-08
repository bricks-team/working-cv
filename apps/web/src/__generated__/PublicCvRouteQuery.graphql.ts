/**
 * @generated SignedSource<<6b11c56eb4971168c73ba625dc27756a>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PublicCvRouteQuery$variables = {
  username: string;
};
export type PublicCvRouteQuery$data = {
  readonly cvByUsername: {
    readonly publicSnapshot: {
      readonly payload: string;
    } | null | undefined;
  } | null | undefined;
};
export type PublicCvRouteQuery = {
  response: PublicCvRouteQuery$data;
  variables: PublicCvRouteQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "username"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "username",
    "variableName": "username"
  }
],
v2 = {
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
    "metadata": null,
    "name": "PublicCvRouteQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "Cv",
        "kind": "LinkedField",
        "name": "cvByUsername",
        "plural": false,
        "selections": [
          (v2/*:: as any*/)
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
    "name": "PublicCvRouteQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "Cv",
        "kind": "LinkedField",
        "name": "cvByUsername",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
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
    "cacheID": "2e1da5e73a6bf7964ca2d7fced168f35",
    "id": null,
    "metadata": {},
    "name": "PublicCvRouteQuery",
    "operationKind": "query",
    "text": "query PublicCvRouteQuery(\n  $username: String!\n) {\n  cvByUsername(username: $username) {\n    publicSnapshot {\n      payload\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "056e8cb834f6cf2bbcf5e657a362ff65";

export default node;
