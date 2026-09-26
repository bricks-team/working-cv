/**
 * @generated SignedSource<<6e401070c367e1d1f5d5800f695caa9e>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type CareerWorkflowsSaveVariantMutation$variables = {
  expectedRevision: number;
  locale: string;
  name: string;
  pdfOptions?: string | null | undefined;
};
export type CareerWorkflowsSaveVariantMutation$data = {
  readonly saveCvVariant: {
    readonly id: string;
    readonly " $fragmentSpreads": FragmentRefs<"CareerWorkflows_viewer">;
  } | null | undefined;
};
export type CareerWorkflowsSaveVariantMutation = {
  response: CareerWorkflowsSaveVariantMutation$data;
  variables: CareerWorkflowsSaveVariantMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "expectedRevision"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "locale"
},
v2 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "name"
},
v3 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "pdfOptions"
},
v4 = [
  {
    "kind": "Variable",
    "name": "expectedRevision",
    "variableName": "expectedRevision"
  },
  {
    "kind": "Variable",
    "name": "locale",
    "variableName": "locale"
  },
  {
    "kind": "Variable",
    "name": "name",
    "variableName": "name"
  },
  {
    "kind": "Variable",
    "name": "pdfOptions",
    "variableName": "pdfOptions"
  }
],
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "createdAt",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/),
      (v2/*:: as any*/),
      (v3/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "CareerWorkflowsSaveVariantMutation",
    "selections": [
      {
        "alias": null,
        "args": (v4/*:: as any*/),
        "concreteType": "Cv",
        "kind": "LinkedField",
        "name": "saveCvVariant",
        "plural": false,
        "selections": [
          (v5/*:: as any*/),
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
    "argumentDefinitions": [
      (v2/*:: as any*/),
      (v1/*:: as any*/),
      (v0/*:: as any*/),
      (v3/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "CareerWorkflowsSaveVariantMutation",
    "selections": [
      {
        "alias": null,
        "args": (v4/*:: as any*/),
        "concreteType": "Cv",
        "kind": "LinkedField",
        "name": "saveCvVariant",
        "plural": false,
        "selections": [
          (v5/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "CvRevisionSummary",
            "kind": "LinkedField",
            "name": "history",
            "plural": true,
            "selections": [
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "revision",
                "storageKey": null
              },
              (v6/*:: as any*/),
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
              (v5/*:: as any*/),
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
              (v5/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "clientName",
                "storageKey": null
              },
              (v6/*:: as any*/),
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
    "cacheID": "a66385f902e705857e5e8dd2d671a722",
    "id": null,
    "metadata": {},
    "name": "CareerWorkflowsSaveVariantMutation",
    "operationKind": "mutation",
    "text": "mutation CareerWorkflowsSaveVariantMutation(\n  $name: String!\n  $locale: String!\n  $expectedRevision: Int!\n  $pdfOptions: String\n) {\n  saveCvVariant(name: $name, locale: $locale, expectedRevision: $expectedRevision, pdfOptions: $pdfOptions) {\n    id\n    ...CareerWorkflows_viewer\n  }\n}\n\nfragment CareerWorkflows_viewer on Cv {\n  history {\n    revision\n    createdAt\n    source\n  }\n  savedVersions {\n    id\n    name\n    locale\n    updatedAt\n    pdfOptions\n  }\n  connections {\n    id\n    clientName\n    createdAt\n    expiresAt\n    lastUsedAt\n    scopes\n  }\n}\n"
  }
};
})();

(node as any).hash = "accba7f166fe0b4c9b083755781b9462";

export default node;
