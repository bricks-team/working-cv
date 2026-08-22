/**
 * @generated SignedSource<<f3e736bd894bb7fe221d4404c5e805b2>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type InsightsRouteQuery$variables = {
  days: number;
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
    "name": "days"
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
      "name": "days",
      "variableName": "days"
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
    "cacheID": "94e0fa5ed343315e674eb1b69c100e9a",
    "id": null,
    "metadata": {},
    "name": "InsightsRouteQuery",
    "operationKind": "query",
    "text": "query InsightsRouteQuery(\n  $days: Int!\n) {\n  viewer {\n    publicSnapshot {\n      publicUrlEnabled\n    }\n    viewStats(days: $days) {\n      totalViews\n      days {\n        day\n        uniques\n        views\n      }\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "eacf15d47b12ddb557f05ef1868e6eaf";

export default node;
