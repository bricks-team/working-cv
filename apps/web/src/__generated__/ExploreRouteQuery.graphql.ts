/**
 * @generated SignedSource<<0f5d910173af002d4d3093dbfa4342a6>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ExploreRouteQuery$variables = {
  cursor?: string | null | undefined;
  limit: number;
  location?: string | null | undefined;
  search?: string | null | undefined;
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
  },
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "location"
  },
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "search"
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
      },
      {
        "kind": "Variable",
        "name": "location",
        "variableName": "location"
      },
      {
        "kind": "Variable",
        "name": "search",
        "variableName": "search"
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
    "cacheID": "c29faafc5c34d9d4705b9dd23f89505c",
    "id": null,
    "metadata": {},
    "name": "ExploreRouteQuery",
    "operationKind": "query",
    "text": "query ExploreRouteQuery(\n  $cursor: String\n  $limit: Int!\n  $location: String\n  $search: String\n) {\n  discoverableCvs(cursor: $cursor, limit: $limit, location: $location, search: $search) {\n    items {\n      avatarUrl\n      displayName\n      headline\n      location\n      username\n    }\n    nextCursor\n  }\n}\n"
  }
};
})();

(node as any).hash = "5aa3ad7be51136ad92d9afa8c75e1714";

export default node;
