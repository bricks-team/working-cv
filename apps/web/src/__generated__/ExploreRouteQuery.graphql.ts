/**
 * @generated SignedSource<<1cc0690a433083655466fab34db15d96>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ExploreRouteQuery$variables = {
  cursor?: string | null | undefined;
  limit: number;
};
export type ExploreRouteQuery$data = {
  readonly discoverableCvs: {
    readonly items: ReadonlyArray<{
      readonly avatarUrl: string | null | undefined;
      readonly displayName: string | null | undefined;
      readonly headline: string | null | undefined;
      readonly location: string | null | undefined;
      readonly username: string;
    }>;
    readonly nextCursor: string | null | undefined;
  };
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
    "name": "cursor"
  },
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
        "name": "cursor",
        "variableName": "cursor"
      },
      {
        "kind": "Variable",
        "name": "limit",
        "variableName": "limit"
      }
    ],
    "concreteType": "PublicCvListingPage",
    "kind": "LinkedField",
    "name": "discoverableCvs",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "PublicCvListing",
        "kind": "LinkedField",
        "name": "items",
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
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "nextCursor",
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
    "cacheID": "e2fb911f0ed658d5220a8655cc860c41",
    "id": null,
    "metadata": {},
    "name": "ExploreRouteQuery",
    "operationKind": "query",
    "text": "query ExploreRouteQuery(\n  $cursor: String\n  $limit: Int!\n) {\n  discoverableCvs(cursor: $cursor, limit: $limit) {\n    items {\n      avatarUrl\n      displayName\n      headline\n      location\n      username\n    }\n    nextCursor\n  }\n}\n"
  }
};
})();

(node as any).hash = "6113f7c960cf3353dd54b40acc6bba7c";

export default node;
