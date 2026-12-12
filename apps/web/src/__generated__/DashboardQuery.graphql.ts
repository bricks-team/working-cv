/**
 * @generated SignedSource<<5760ae15b770a33102cefd623f94ce79>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type DashboardQuery$variables = {
  editing?: boolean | null | undefined;
  resumeId?: string | null | undefined;
};
export type DashboardQuery$data = {
  readonly viewer: {
    readonly document: {
      readonly payload: string;
      readonly revision: number;
      readonly version: number;
    } | null | undefined;
    readonly publicSnapshot: {
      readonly publicUrlEnabled: boolean;
    } | null | undefined;
    readonly publicationResumeId: string | null | undefined;
    readonly savedVersions: ReadonlyArray<{
      readonly id: string;
      readonly name: string;
    }>;
    readonly " $fragmentSpreads": FragmentRefs<"DashboardContent_viewer">;
  } | null | undefined;
};
export type DashboardQuery = {
  response: DashboardQuery$data;
  variables: DashboardQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": true,
  "kind": "LocalArgument",
  "name": "editing"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "resumeId"
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "publicationResumeId",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "concreteType": "CvVariant",
  "kind": "LinkedField",
  "name": "savedVersions",
  "plural": true,
  "selections": [
    (v3/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "name",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v5 = [
  {
    "kind": "Variable",
    "name": "resumeId",
    "variableName": "resumeId"
  }
],
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "payload",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": (v5/*:: as any*/),
  "concreteType": "CvDocument",
  "kind": "LinkedField",
  "name": "document",
  "plural": false,
  "selections": [
    (v6/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "version",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "revision",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "publicUrlEnabled",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "DashboardQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "Cv",
        "kind": "LinkedField",
        "name": "viewer",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
          (v4/*:: as any*/),
          (v7/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "PublicCv",
            "kind": "LinkedField",
            "name": "publicSnapshot",
            "plural": false,
            "selections": [
              (v8/*:: as any*/)
            ],
            "storageKey": null
          },
          {
            "args": (v5/*:: as any*/),
            "kind": "FragmentSpread",
            "name": "DashboardContent_viewer"
          }
        ],
        "storageKey": null
      }
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v1/*:: as any*/),
      (v0/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "DashboardQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "Cv",
        "kind": "LinkedField",
        "name": "viewer",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
          (v4/*:: as any*/),
          (v7/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "PublicCv",
            "kind": "LinkedField",
            "name": "publicSnapshot",
            "plural": false,
            "selections": [
              (v8/*:: as any*/),
              {
                "condition": "editing",
                "kind": "Condition",
                "passingValue": true,
                "selections": [
                  (v6/*:: as any*/)
                ]
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "documentRevision",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "discoverable",
                "storageKey": null
              }
            ],
            "storageKey": null
          },
          (v3/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "shareToken",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "preferredLocale",
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "bf3b226bdd15173e6b686876016b9357",
    "id": null,
    "metadata": {},
    "name": "DashboardQuery",
    "operationKind": "query",
    "text": "query DashboardQuery(\n  $resumeId: ID\n  $editing: Boolean = true\n) {\n  viewer {\n    publicationResumeId\n    savedVersions {\n      id\n      name\n    }\n    document(resumeId: $resumeId) {\n      payload\n      version\n      revision\n    }\n    publicSnapshot {\n      publicUrlEnabled\n    }\n    ...DashboardContent_viewer_3JsoTa\n    id\n  }\n}\n\nfragment DashboardContent_viewer_3JsoTa on Cv {\n  id\n  ...PublicationSource_viewer\n  publicationResumeId\n  preferredLocale\n  document(resumeId: $resumeId) {\n    payload\n    revision\n    version\n  }\n  publicSnapshot {\n    payload @include(if: $editing)\n    documentRevision\n    discoverable\n    publicUrlEnabled\n  }\n  shareToken\n}\n\nfragment PublicationSource_viewer on Cv {\n  publicationResumeId\n  savedVersions {\n    id\n    name\n  }\n  shareToken\n  publicSnapshot {\n    publicUrlEnabled\n  }\n}\n"
  }
};
})();

(node as any).hash = "140ec73f0dae71e0093df467da9461f0";

export default node;
