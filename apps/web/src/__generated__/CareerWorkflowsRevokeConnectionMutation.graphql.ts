/**
 * @generated SignedSource<<439c6afafa7b20d7f59aa1f740e3a7e0>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type CareerWorkflowsRevokeConnectionMutation$variables = {
  id: string;
};
export type CareerWorkflowsRevokeConnectionMutation$data = {
  readonly revokeOAuthConnection: {
    readonly id: string;
    readonly " $fragmentSpreads": FragmentRefs<"CareerWorkflows_viewer">;
  } | null | undefined;
};
export type CareerWorkflowsRevokeConnectionMutation = {
  response: CareerWorkflowsRevokeConnectionMutation$data;
  variables: CareerWorkflowsRevokeConnectionMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "id"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "id",
    "variableName": "id"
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
  "name": "createdAt",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "CareerWorkflowsRevokeConnectionMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "Cv",
        "kind": "LinkedField",
        "name": "revokeOAuthConnection",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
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
    "name": "CareerWorkflowsRevokeConnectionMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "Cv",
        "kind": "LinkedField",
        "name": "revokeOAuthConnection",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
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
              (v3/*:: as any*/),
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
              (v3/*:: as any*/),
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
    "cacheID": "d631d966d96fae5c437494ac1b76dbe2",
    "id": null,
    "metadata": {},
    "name": "CareerWorkflowsRevokeConnectionMutation",
    "operationKind": "mutation",
    "text": "mutation CareerWorkflowsRevokeConnectionMutation(\n  $id: ID!\n) {\n  revokeOAuthConnection(id: $id) {\n    id\n    ...CareerWorkflows_viewer\n  }\n}\n\nfragment CareerWorkflows_viewer on Cv {\n  history {\n    revision\n    createdAt\n    source\n  }\n  savedVersions {\n    id\n    name\n    locale\n    updatedAt\n    pdfOptions\n  }\n  connections {\n    id\n    clientName\n    createdAt\n    expiresAt\n    lastUsedAt\n    scopes\n  }\n}\n"
  }
};
})();

(node as any).hash = "850e6770021b0bc01858c8e99ba1d67a";

export default node;
