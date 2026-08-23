/**
 * @generated SignedSource<<d57413f58bfead6f92817aa64b019838>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type InsightsRouteQuery$variables = {
  from?: string | null | undefined;
  hours?: number | null | undefined;
  to?: string | null | undefined;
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
      readonly hours: ReadonlyArray<{
        readonly hour: string;
        readonly uniques: number;
        readonly views: number;
      }>;
      readonly totalViews: number;
      readonly windowUniques: number;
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
    "name": "hours"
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
  "args": null,
  "kind": "ScalarField",
  "name": "uniques",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "views",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": [
    {
      "kind": "Variable",
      "name": "from",
      "variableName": "from"
    },
    {
      "kind": "Variable",
      "name": "hours",
      "variableName": "hours"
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
      "kind": "ScalarField",
      "name": "windowUniques",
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
        (v2/*:: as any*/),
        (v3/*:: as any*/)
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "CvViewHour",
      "kind": "LinkedField",
      "name": "hours",
      "plural": true,
      "selections": [
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "hour",
          "storageKey": null
        },
        (v2/*:: as any*/),
        (v3/*:: as any*/)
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
    "cacheID": "8a19a94d73a07eb0edb88b798d6ae409",
    "id": null,
    "metadata": {},
    "name": "InsightsRouteQuery",
    "operationKind": "query",
    "text": "query InsightsRouteQuery(\n  $from: String\n  $hours: Int\n  $to: String\n) {\n  viewer {\n    publicSnapshot {\n      publicUrlEnabled\n    }\n    viewStats(from: $from, hours: $hours, to: $to) {\n      totalViews\n      windowUniques\n      days {\n        day\n        uniques\n        views\n      }\n      hours {\n        hour\n        uniques\n        views\n      }\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "fb00e0a5389007e517d67ae41f3f1e00";

export default node;
