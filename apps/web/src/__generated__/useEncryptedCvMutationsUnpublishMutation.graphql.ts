/**
 * @generated SignedSource<<dcef65420de80b836ce578946e3f1225>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type useEncryptedCvMutationsUnpublishMutation$variables = Record<PropertyKey, never>;
export type useEncryptedCvMutationsUnpublishMutation$data = {
  readonly unpublishCv: {
    readonly id: string;
  } | null | undefined;
};
export type useEncryptedCvMutationsUnpublishMutation = {
  response: useEncryptedCvMutationsUnpublishMutation$data;
  variables: useEncryptedCvMutationsUnpublishMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "Cv",
    "kind": "LinkedField",
    "name": "unpublishCv",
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
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "useEncryptedCvMutationsUnpublishMutation",
    "selections": (v0/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "useEncryptedCvMutationsUnpublishMutation",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "7a6856fa891542c425e125fa8f362e64",
    "id": null,
    "metadata": {},
    "name": "useEncryptedCvMutationsUnpublishMutation",
    "operationKind": "mutation",
    "text": "mutation useEncryptedCvMutationsUnpublishMutation {\n  unpublishCv {\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "373bdb8021e3eb2d6e6ab5bad8df085c";

export default node;
