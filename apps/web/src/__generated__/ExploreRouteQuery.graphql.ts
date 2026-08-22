/**
 * @generated SignedSource<<077833b69e3ed513a34bd0fdea081632>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ExploreRouteQuery$variables = {
  limit: number;
};
export type ExploreRouteQuery$data = {
  readonly recentCvs: ReadonlyArray<{
    readonly avatarUrl: string | null | undefined;
    readonly displayName: string | null | undefined;
    readonly headline: string | null | undefined;
    readonly location: string | null | undefined;
    readonly username: string;
  }>;
};
export type ExploreRouteQuery = {
  response: ExploreRouteQuery$data;
  variables: ExploreRouteQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "limit"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "limit",
        "variableName": "limit"
      }
    ],
    "concreteType": "PublicCvListing",
    "kind": "LinkedField",
    "name": "recentCvs",
    "plural": true,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "avatarUrl",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "displayName",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "headline",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "location",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "username",
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "ExploreRouteQuery",
    "selections": (v1/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "ExploreRouteQuery",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "2138f2f49700249aaefd613e826bc32b",
    "id": null,
    "metadata": {},
    "name": "ExploreRouteQuery",
    "operationKind": "query",
    "text": "query ExploreRouteQuery(\n  $limit: Int!\n) {\n  recentCvs(limit: $limit) {\n    avatarUrl\n    displayName\n    headline\n    location\n    username\n  }\n}\n"
  }
};
})();

(node as any).hash = "93fc1550fd4578d0181421c2f1dcbb28";

export default node;
