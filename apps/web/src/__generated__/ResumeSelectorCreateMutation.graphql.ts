/**
 * @generated SignedSource<<8fb781f2da220947849f594b3e8f1886>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ResumeSelectorCreateMutation$variables = {
  copyFromId?: string | null | undefined;
  expectedRevision?: number | null | undefined;
  id: string;
  locale: string;
  name: string;
};
export type ResumeSelectorCreateMutation$data = {
  readonly saveCvVariant: {
    readonly document: {
      readonly payload: string;
      readonly revision: number;
      readonly version: number;
    } | null | undefined;
    readonly id: string;
    readonly savedVersions: ReadonlyArray<{
      readonly id: string;
      readonly name: string;
    }>;
  } | null | undefined;
};
export type ResumeSelectorCreateMutation = {
  response: ResumeSelectorCreateMutation$data;
  variables: ResumeSelectorCreateMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "copyFromId"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "expectedRevision"
},
v2 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "id"
},
v3 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "locale"
},
v4 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "name"
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v6 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "copyFromId",
        "variableName": "copyFromId"
      },
      {
        "kind": "Variable",
        "name": "expectedRevision",
        "variableName": "expectedRevision"
      },
      {
        "kind": "Variable",
        "name": "id",
        "variableName": "id"
      },
      {
        "kind": "Variable",
        "name": "locale",
        "variableName": "locale"
      },
      {
        "kind": "Variable",
        "name": "name",
        "variableName": "name"
      }
    ],
    "concreteType": "Cv",
    "kind": "LinkedField",
    "name": "saveCvVariant",
    "plural": false,
    "selections": [
      (v5/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "concreteType": "CvVariant",
        "kind": "LinkedField",
        "name": "savedVersions",
        "plural": true,
        "selections": [
          (v5/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "name",
            "storageKey": null
          }
        ],
        "storageKey": null
      },
      {
        "alias": null,
        "args": [
          {
            "kind": "Variable",
            "name": "resumeId",
            "variableName": "id"
          }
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
            "name": "revision",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "version",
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
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/),
      (v2/*:: as any*/),
      (v3/*:: as any*/),
      (v4/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "ResumeSelectorCreateMutation",
    "selections": (v6/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v2/*:: as any*/),
      (v4/*:: as any*/),
      (v3/*:: as any*/),
      (v0/*:: as any*/),
      (v1/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "ResumeSelectorCreateMutation",
    "selections": (v6/*:: as any*/)
  },
  "params": {
    "cacheID": "505c6e893450d10cc7f2cf225aa199d0",
    "id": null,
    "metadata": {},
    "name": "ResumeSelectorCreateMutation",
    "operationKind": "mutation",
    "text": "mutation ResumeSelectorCreateMutation(\n  $id: ID!\n  $name: String!\n  $locale: String!\n  $copyFromId: ID\n  $expectedRevision: Int\n) {\n  saveCvVariant(id: $id, name: $name, locale: $locale, copyFromId: $copyFromId, expectedRevision: $expectedRevision) {\n    id\n    savedVersions {\n      id\n      name\n    }\n    document(resumeId: $id) {\n      payload\n      revision\n      version\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "1dba98eb0a24dbf35b9eaf803b907eeb";

export default node;
