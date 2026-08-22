/**
 * @generated SignedSource<<e36f3d51d295af8a3eb39ef95848e1ff>>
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
  publicUrlEnabled?: boolean | null | undefined;
  version: number;
};
export type useCvMutationsPublishMutation$variables = {
  input: PublicCvInput;
};
export type useCvMutationsPublishMutation$data = {
  readonly publishCv: {
    readonly id: string;
  } | null | undefined;
};
export type useCvMutationsPublishMutation = {
  response: useCvMutationsPublishMutation$data;
  variables: useCvMutationsPublishMutation$variables;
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
    "name": "useCvMutationsPublishMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "useCvMutationsPublishMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "ead928bd6a2aa78b813f746b4e1380e2",
    "id": null,
    "metadata": {},
    "name": "useCvMutationsPublishMutation",
    "operationKind": "mutation",
    "text": "mutation useCvMutationsPublishMutation(\n  $input: PublicCvInput!\n) {\n  publishCv(input: $input) {\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "319315c05beb2fff511d357891759283";

export default node;
