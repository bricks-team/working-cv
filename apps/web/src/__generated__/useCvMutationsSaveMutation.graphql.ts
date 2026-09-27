/**
 * @generated SignedSource<<6f09df9380dd5674cead4b59a0aeafb9>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type CvDocumentInput = {
  expectedRevision: number;
  payload: string;
  version: number;
};
export type useCvMutationsSaveMutation$variables = {
  input: CvDocumentInput;
};
export type useCvMutationsSaveMutation$data = {
  readonly saveDocument: {
    readonly document: {
      readonly payload: string;
      readonly revision: number;
      readonly version: number;
    } | null | undefined;
    readonly id: string;
  } | null | undefined;
};
export type useCvMutationsSaveMutation = {
  response: useCvMutationsSaveMutation$data;
  variables: useCvMutationsSaveMutation$variables;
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
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "input",
        "variableName": "input"
      }
    ],
    "concreteType": "Cv",
    "kind": "LinkedField",
    "name": "saveDocument",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "id",
        "storageKey": null
      },
      {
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
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "revision",
            "storageKey": null
          }
        ],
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
    "name": "useCvMutationsSaveMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "useCvMutationsSaveMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "f7b64d74f2a37bcb7009ffae17c3383d",
    "id": null,
    "metadata": {},
    "name": "useCvMutationsSaveMutation",
    "operationKind": "mutation",
    "text": "mutation useCvMutationsSaveMutation(\n  $input: CvDocumentInput!\n) {\n  saveDocument(input: $input) {\n    id\n    document {\n      payload\n      version\n      revision\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "8bb22bf5984a5d75e393127fd1b4f073";

export default node;
