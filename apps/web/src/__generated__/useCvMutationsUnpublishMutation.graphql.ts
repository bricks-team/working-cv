/**
 * @generated SignedSource<<52be5fb8c3b63d6153fbe27fdafb3c8a>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type useCvMutationsUnpublishMutation$variables = Record<PropertyKey, never>;
export type useCvMutationsUnpublishMutation$data = {
  readonly unpublishCv: {
    readonly id: string;
  } | null | undefined;
};
export type useCvMutationsUnpublishMutation = {
  response: useCvMutationsUnpublishMutation$data;
  variables: useCvMutationsUnpublishMutation$variables;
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
    "name": "useCvMutationsUnpublishMutation",
    "selections": (v0/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "useCvMutationsUnpublishMutation",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "cd29308f4efc25104a4171453aa95034",
    "id": null,
    "metadata": {},
    "name": "useCvMutationsUnpublishMutation",
    "operationKind": "mutation",
    "text": "mutation useCvMutationsUnpublishMutation {\n  unpublishCv {\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "ec93796c4e32d0886214c11c1e8381e5";

export default node;
