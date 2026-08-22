/**
 * @generated SignedSource<<759f93a0992a191b60af199eca3c0e42>>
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
    readonly publicSnapshot: {
      readonly discoverable: boolean;
      readonly publicUrlEnabled: boolean;
    } | null | undefined;
    readonly shareToken: string | null | undefined;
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
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "shareToken",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "PublicCv",
        "kind": "LinkedField",
        "name": "publicSnapshot",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "discoverable",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "publicUrlEnabled",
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
    "cacheID": "8e840499f60964079b1a49c00f59bce8",
    "id": null,
    "metadata": {},
    "name": "useCvMutationsUnpublishMutation",
    "operationKind": "mutation",
    "text": "mutation useCvMutationsUnpublishMutation {\n  unpublishCv {\n    id\n    shareToken\n    publicSnapshot {\n      discoverable\n      publicUrlEnabled\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "668a0be57027d74783fa25d436c50f72";

export default node;
