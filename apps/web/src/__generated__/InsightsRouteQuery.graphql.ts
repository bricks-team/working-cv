/**
 * @generated SignedSource<<1cfded5dfc36730bf67a3f84a6c76f91>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type InsightsRouteQuery$variables = {
  from: string;
  to: string;
};
export type InsightsRouteQuery$data = {
  readonly viewer: {
    readonly publicSnapshot: {
      readonly publicUrlEnabled: boolean;
    } | null | undefined;
    readonly viewStats: {
      readonly days: ReadonlyArray<{
        readonly day: string;
        readonly uniques: number;
        readonly views: number;
      }>;
      readonly totalViews: number;
    } | null | undefined;
  } | null | undefined;
};
export type InsightsRouteQuery = {
  response: InsightsRouteQuery$data;
  variables: InsightsRouteQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "from"
  },
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "to"
  }
],
v1 = {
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
      "name": "publicUrlEnabled",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": [
    {
      "kind": "Variable",
      "name": "from",
      "variableName": "from"
    },
    {
      "kind": "Variable",
      "name": "to",
      "variableName": "to"
    }
  ],
  "concreteType": "CvViewStats",
  "kind": "LinkedField",
  "name": "viewStats",
  "plural": false,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "totalViews",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "CvViewDay",
      "kind": "LinkedField",
      "name": "days",
      "plural": true,
      "selections": [
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "day",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "uniques",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "views",
          "storageKey": null
        }
      ],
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
    "name": "InsightsRouteQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "Cv",
        "kind": "LinkedField",
        "name": "viewer",
        "plural": false,
        "selections": [
          (v1/*:: as any*/),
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
    "name": "InsightsRouteQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "Cv",
        "kind": "LinkedField",
        "name": "viewer",
        "plural": false,
        "selections": [
          (v1/*:: as any*/),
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
    "cacheID": "f6ac3b03dae93b6934cb28f4a296e919",
    "id": null,
    "metadata": {},
    "name": "InsightsRouteQuery",
    "operationKind": "query",
    "text": "query InsightsRouteQuery(\n  $from: String!\n  $to: String!\n) {\n  viewer {\n    publicSnapshot {\n      publicUrlEnabled\n    }\n    viewStats(from: $from, to: $to) {\n      totalViews\n      days {\n        day\n        uniques\n        views\n      }\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "2a0af7473b762943df8d34113ee6457c";

export default node;
