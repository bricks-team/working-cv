/**
 * @generated SignedSource<<8a07de1e33a4489fd68514f2e5079723>>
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
    readonly viewStats: {
      readonly asOf: string;
      readonly breakdown: ReadonlyArray<{
        readonly dimension: string;
        readonly value: string;
        readonly views: number;
      }>;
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
  "kind": "ScalarField",
  "name": "views",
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
      "name": "asOf",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "CvViewBreakdown",
      "kind": "LinkedField",
      "name": "breakdown",
      "plural": true,
      "selections": [
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "dimension",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "value",
          "storageKey": null
        },
        (v1/*:: as any*/)
      ],
      "storageKey": null
    },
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
        (v1/*:: as any*/)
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
        (v1/*:: as any*/)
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
    "cacheID": "357cae94be2adcdf325676f08e3fe50b",
    "id": null,
    "metadata": {},
    "name": "InsightsRouteQuery",
    "operationKind": "query",
    "text": "query InsightsRouteQuery(\n  $from: String\n  $hours: Int\n  $to: String\n) {\n  viewer {\n    viewStats(from: $from, hours: $hours, to: $to) {\n      asOf\n      breakdown {\n        dimension\n        value\n        views\n      }\n      totalViews\n      windowUniques\n      days {\n        day\n        uniques\n        views\n      }\n      hours {\n        hour\n        uniques\n        views\n      }\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "3888bb90e0f82912ff61157b0ffd039f";

export default node;
