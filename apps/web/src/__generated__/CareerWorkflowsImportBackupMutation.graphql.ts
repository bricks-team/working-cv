/**
 * @generated SignedSource<<ea511dd08f8ac30ec298c7286d6c9da1>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type CvDocumentInput = {
  expectedRevision: number;
  payload: string;
  version: number;
};
export type CareerWorkflowsImportBackupMutation$variables = {
  input: CvDocumentInput;
};
export type CareerWorkflowsImportBackupMutation$data = {
  readonly restoreBackupDocument: {
    readonly document: {
      readonly payload: string;
      readonly revision: number;
      readonly version: number;
    } | null | undefined;
    readonly id: string;
    readonly " $fragmentSpreads": FragmentRefs<"CareerWorkflows_viewer">;
  } | null | undefined;
};
export type CareerWorkflowsImportBackupMutation = {
  response: CareerWorkflowsImportBackupMutation$data;
  variables: CareerWorkflowsImportBackupMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "input"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "input",
    "variableName": "input"
  }
],
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "revision",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "concreteType": "CvDocument",
  "kind": "LinkedField",
  "name": "document",
  "plural": false,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "payload",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "version",
      "storageKey": null
    },
    (v3/*:: as any*/)
  ],
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "createdAt",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "CareerWorkflowsImportBackupMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "Cv",
        "kind": "LinkedField",
        "name": "restoreBackupDocument",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
          (v4/*:: as any*/),
          {
            "args": null,
            "kind": "FragmentSpread",
            "name": "CareerWorkflows_viewer"
          }
        ],
        "storageKey": null
      }
    ],
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "CareerWorkflowsImportBackupMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "Cv",
        "kind": "LinkedField",
        "name": "restoreBackupDocument",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
          (v4/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "CvRevisionSummary",
            "kind": "LinkedField",
            "name": "history",
            "plural": true,
            "selections": [
              (v3/*:: as any*/),
              (v5/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "source",
                "storageKey": null
              }
            ],
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "CvVariant",
            "kind": "LinkedField",
            "name": "savedVersions",
            "plural": true,
            "selections": [
              (v2/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "name",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "locale",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "updatedAt",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "pdfOptions",
                "storageKey": null
              }
            ],
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "OAuthConnection",
            "kind": "LinkedField",
            "name": "connections",
            "plural": true,
            "selections": [
              (v2/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "clientName",
                "storageKey": null
              },
              (v5/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "expiresAt",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "lastUsedAt",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "scopes",
                "storageKey": null
              }
            ],
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "4439caca9806230cfa98b36c7ea65429",
    "id": null,
    "metadata": {},
    "name": "CareerWorkflowsImportBackupMutation",
    "operationKind": "mutation",
    "text": "mutation CareerWorkflowsImportBackupMutation(\n  $input: CvDocumentInput!\n) {\n  restoreBackupDocument(input: $input) {\n    id\n    document {\n      payload\n      version\n      revision\n    }\n    ...CareerWorkflows_viewer\n  }\n}\n\nfragment CareerWorkflows_viewer on Cv {\n  history {\n    revision\n    createdAt\n    source\n  }\n  savedVersions {\n    id\n    name\n    locale\n    updatedAt\n    pdfOptions\n  }\n  connections {\n    id\n    clientName\n    createdAt\n    expiresAt\n    lastUsedAt\n    scopes\n  }\n}\n"
  }
};
})();

(node as any).hash = "3444480e71ddacfdb88c27bb739d02cb";

export default node;
