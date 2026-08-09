/**
 * @generated SignedSource<<34743b3f7b96bd8ed3d78051736b3585>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PublicCvInput = {
  displayName?: string | null | undefined;
  headline?: string | null | undefined;
  location?: string | null | undefined;
  payload: string;
  version: number;
};
export type useEncryptedCvMutationsPublishMutation$variables = {
  input: PublicCvInput;
};
export type useEncryptedCvMutationsPublishMutation$data = {
  readonly publishCv: {
    readonly id: string;
  } | null | undefined;
};
export type useEncryptedCvMutationsPublishMutation = {
  response: useEncryptedCvMutationsPublishMutation$data;
  variables: useEncryptedCvMutationsPublishMutation$variables;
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
    "name": "publishCv",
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
    "name": "useEncryptedCvMutationsPublishMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "useEncryptedCvMutationsPublishMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "173b5a7605b9067335a2e5ca5ffa2f2f",
    "id": null,
    "metadata": {},
    "name": "useEncryptedCvMutationsPublishMutation",
    "operationKind": "mutation",
    "text": "mutation useEncryptedCvMutationsPublishMutation(\n  $input: PublicCvInput!\n) {\n  publishCv(input: $input) {\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "1812d85ddb79c79b97436b01b5a7be3c";

export default node;
