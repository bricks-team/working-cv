/**
 * @generated SignedSource<<e0621957f4f86ee3579b5a596f0af607>>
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
  resumeId?: string | null | undefined;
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
  },
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "resumeId"
  }
],
v1 = {
  "kind": "Variable",
  "name": "resumeId",
  "variableName": "resumeId"
},
v2 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "input",
        "variableName": "input"
      },
      (v1/*:: as any*/)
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
        "args": [
          (v1/*:: as any*/)
        ],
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
    "selections": (v2/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "useCvMutationsSaveMutation",
    "selections": (v2/*:: as any*/)
  },
  "params": {
    "cacheID": "c2953eb8974c28662414777ecaa93a35",
    "id": null,
    "metadata": {},
    "name": "useCvMutationsSaveMutation",
    "operationKind": "mutation",
    "text": "mutation useCvMutationsSaveMutation(\n  $input: CvDocumentInput!\n  $resumeId: ID\n) {\n  saveDocument(input: $input, resumeId: $resumeId) {\n    id\n    document(resumeId: $resumeId) {\n      payload\n      version\n      revision\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "fedc4870dfef1ac90df11df85573793d";

export default node;
