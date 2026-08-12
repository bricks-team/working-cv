/**
 * @generated SignedSource<<f8e724791207f45ffa4df4fb4d058635>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type useCompanySearchQuery$variables = {
  limit: number;
  locale: string;
  search: string;
};
export type useCompanySearchQuery$data = {
  readonly companies: ReadonlyArray<{
    readonly englishName: string;
    readonly id: string;
    readonly localName: string;
    readonly logoUrl: string | null | undefined;
    readonly name: string;
    readonly websiteUrl: string;
  }>;
};
export type useCompanySearchQuery = {
  response: useCompanySearchQuery$data;
  variables: useCompanySearchQuery$variables;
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
    "concreteType": "CompanySearchResult",
    "kind": "LinkedField",
    "name": "companies",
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
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "logoUrl",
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
    "name": "useCompanySearchQuery",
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
    "name": "useCompanySearchQuery",
    "selections": (v3/*:: as any*/)
  },
  "params": {
    "cacheID": "adffac652dd0ad3a29aef6875d0be62e",
    "id": null,
    "metadata": {},
    "name": "useCompanySearchQuery",
    "operationKind": "query",
    "text": "query useCompanySearchQuery(\n  $search: String!\n  $locale: String!\n  $limit: Int!\n) {\n  companies(search: $search, locale: $locale, limit: $limit) {\n    id\n    name\n    englishName\n    localName\n    websiteUrl\n    logoUrl\n  }\n}\n"
  }
};
})();

(node as any).hash = "61eff40322a7b9ffa817fac065f6afaa";

export default node;
