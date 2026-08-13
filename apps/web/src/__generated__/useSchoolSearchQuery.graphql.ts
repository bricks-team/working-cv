/**
 * @generated SignedSource<<b6a577ed74c3bb94e2b65727117f5ba7>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type useSchoolSearchQuery$variables = {
  limit: number;
  locale: string;
  search: string;
};
export type useSchoolSearchQuery$data = {
  readonly schools: ReadonlyArray<{
    readonly englishName: string;
    readonly id: string;
    readonly localName: string;
    readonly name: string;
    readonly websiteUrl: string;
  }>;
};
export type useSchoolSearchQuery = {
  response: useSchoolSearchQuery$data;
  variables: useSchoolSearchQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "limit"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "locale"
},
v2 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "search"
},
v3 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "limit",
        "variableName": "limit"
      },
      {
        "kind": "Variable",
        "name": "locale",
        "variableName": "locale"
      },
      {
        "kind": "Variable",
        "name": "search",
        "variableName": "search"
      }
    ],
    "concreteType": "SchoolSearchResult",
    "kind": "LinkedField",
    "name": "schools",
    "plural": true,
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
        "name": "name",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "englishName",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "localName",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "websiteUrl",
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
      (v2/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "useSchoolSearchQuery",
    "selections": (v3/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v2/*:: as any*/),
      (v1/*:: as any*/),
      (v0/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "useSchoolSearchQuery",
    "selections": (v3/*:: as any*/)
  },
  "params": {
    "cacheID": "7a02c4a83cd0665cc605ee586d8a20f6",
    "id": null,
    "metadata": {},
    "name": "useSchoolSearchQuery",
    "operationKind": "query",
    "text": "query useSchoolSearchQuery(\n  $search: String!\n  $locale: String!\n  $limit: Int!\n) {\n  schools(search: $search, locale: $locale, limit: $limit) {\n    id\n    name\n    englishName\n    localName\n    websiteUrl\n  }\n}\n"
  }
};
})();

(node as any).hash = "7ebc76ec9429773527a86088c6492307";

export default node;
