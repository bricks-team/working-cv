/**
 * @generated SignedSource<<0397b94cf99367453019e8493c95e6d1>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type CareerWorkflowsVariantQuery$variables = {
  id: string;
};
export type CareerWorkflowsVariantQuery$data = {
  readonly cvVariant: {
    readonly payload: string | null | undefined;
    readonly pdfOptions: string | null | undefined;
  } | null | undefined;
};
export type CareerWorkflowsVariantQuery = {
  response: CareerWorkflowsVariantQuery$data;
  variables: CareerWorkflowsVariantQuery$variables;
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
  "name": "payload",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "pdfOptions",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "CareerWorkflowsVariantQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "CvVariant",
        "kind": "LinkedField",
        "name": "cvVariant",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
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
    "name": "CareerWorkflowsVariantQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "CvVariant",
        "kind": "LinkedField",
        "name": "cvVariant",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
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
    "cacheID": "acbc58e02858ce0526e220ed2cbc6b18",
    "id": null,
    "metadata": {},
    "name": "CareerWorkflowsVariantQuery",
    "operationKind": "query",
    "text": "query CareerWorkflowsVariantQuery(\n  $id: ID!\n) {\n  cvVariant(id: $id) {\n    payload\n    pdfOptions\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "a2abe06bd6fa9683cd801bc0de26f0af";

export default node;
