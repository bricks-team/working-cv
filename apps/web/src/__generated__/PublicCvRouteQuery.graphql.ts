/**
 * @generated SignedSource<<ed0b09928d98c0e4b675311990ff57d2>>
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
    readonly avatarUrl: string | null | undefined;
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
  "kind": "ScalarField",
  "name": "avatarUrl",
  "storageKey": null
},
v3 = {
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
          (v2/*:: as any*/),
          (v3/*:: as any*/)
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
          (v3/*:: as any*/),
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
    "cacheID": "16e3a562fd18030542c0a303e7303618",
    "id": null,
    "metadata": {},
    "name": "PublicCvRouteQuery",
    "operationKind": "query",
    "text": "query PublicCvRouteQuery(\n  $username: String!\n) {\n  cvByUsername(username: $username) {\n    avatarUrl\n    publicSnapshot {\n      payload\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "9b68cf9ca95d57b3eeba679f04e00933";

export default node;
