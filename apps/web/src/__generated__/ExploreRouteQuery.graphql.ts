/**
 * @generated SignedSource<<7fe73ad05355e91f4d4fafb6d2519be7>>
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
    "cacheID": "c4a84aaed3c91c533d9867cde3e7449e",
    "id": null,
    "metadata": {},
    "name": "ExploreRouteQuery",
    "operationKind": "query",
    "text": "query ExploreRouteQuery(\n  $limit: Int!\n) {\n  recentCvs(limit: $limit) {\n    avatarUrl\n    displayName\n    headline\n    username\n  }\n}\n"
  }
};
})();

(node as any).hash = "4367e6a2ad6fc1c87819abe2e1369dc6";

export default node;
