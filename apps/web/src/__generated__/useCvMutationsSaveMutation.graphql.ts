/**
 * @generated SignedSource<<dcde007ae48d320766ac98fc99de544a>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type CvDocumentInput = {
  payload: string;
  version: number;
};
export type useCvMutationsSaveMutation$variables = {
  input: CvDocumentInput;
};
export type useCvMutationsSaveMutation$data = {
  readonly saveDocument: {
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
    "cacheID": "3aa1f279f5d9800712a83f3d987c70a0",
    "id": null,
    "metadata": {},
    "name": "useCvMutationsSaveMutation",
    "operationKind": "mutation",
    "text": "mutation useCvMutationsSaveMutation(\n  $input: CvDocumentInput!\n) {\n  saveDocument(input: $input) {\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "16a4ba023c296d5e239dc8c68893580b";

export default node;
