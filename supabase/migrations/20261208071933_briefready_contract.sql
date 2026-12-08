-- Generated from the command contracts. Apply after the private core.
create extension if not exists pg_jsonschema with schema extensions;
create function br.dispatch(op text,b jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog set statement_timeout='5s' as $$
declare spec jsonb := ($schema${
  "account": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {},
    "additionalProperties": false
  },
  "profile": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "name": {
        "type": "string",
        "maxLength": 80
      },
      "language": {
        "type": "string",
        "maxLength": 60
      }
    },
    "required": [
      "name",
      "language"
    ],
    "additionalProperties": false
  },
  "deletion": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {},
    "additionalProperties": false
  },
  "consent": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "allowed": {
        "type": "boolean"
      }
    },
    "required": [
      "allowed"
    ],
    "additionalProperties": false
  },
  "list": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "search": {
        "type": "string",
        "maxLength": 120
      },
      "page": {
        "type": "integer",
        "minimum": 0,
        "maximum": 10000
      }
    },
    "required": [
      "search",
      "page"
    ],
    "additionalProperties": false
  },
  "get": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "create": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "project": {
        "type": "object",
        "properties": {
          "items": {
            "maxItems": 500,
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "id": {
                  "type": "string",
                  "format": "uuid",
                  "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
                },
                "text": {
                  "type": "string",
                  "maxLength": 4000
                },
                "category": {
                  "type": "string",
                  "enum": [
                    "Objective",
                    "Scope",
                    "Features",
                    "Constraints",
                    "Dependencies",
                    "Content",
                    "Timeline",
                    "Budget",
                    "Responsibilities",
                    "Acceptance criteria",
                    "Exclusions"
                  ]
                },
                "source": {
                  "type": "integer",
                  "minimum": 0,
                  "maximum": 9007199254740991
                },
                "manual": {
                  "type": "boolean"
                },
                "quote": {
                  "type": "string",
                  "maxLength": 65536
                },
                "status": {
                  "type": "string",
                  "enum": [
                    "Proposed",
                    "Unclear",
                    "Accepted",
                    "Rejected"
                  ]
                },
                "client": {
                  "type": "boolean"
                },
                "developer": {
                  "type": "boolean"
                },
                "block": {
                  "type": "boolean"
                },
                "needs": {
                  "maxItems": 100,
                  "type": "array",
                  "items": {
                    "type": "string",
                    "format": "uuid",
                    "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
                  }
                }
              },
              "required": [
                "id",
                "text",
                "category",
                "source",
                "quote",
                "status",
                "client",
                "developer",
                "block"
              ],
              "additionalProperties": false
            }
          },
          "notes": {
            "type": "string",
            "maxLength": 100000
          },
          "date": {
            "type": "string",
            "format": "date-time",
            "pattern": "^(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))T(?:(?:[01]\\d|2[0-3]):[0-5]\\d:[0-5]\\d(?:\\.\\d+)?(?:Z))$"
          },
          "id": {
            "type": "string",
            "format": "uuid",
            "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
          },
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 120
          },
          "mode": {
            "type": "string",
            "enum": [
              "Client",
              "Developer"
            ]
          },
          "sources": {
            "minItems": 1,
            "maxItems": 500,
            "type": "array",
            "items": {
              "type": "string",
              "maxLength": 150000
            }
          },
          "questions": {
            "maxItems": 500,
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "text": {
                  "type": "string",
                  "maxLength": 4000
                },
                "priority": {
                  "type": "integer",
                  "minimum": 1,
                  "maximum": 3
                },
                "status": {
                  "type": "string",
                  "enum": [
                    "Open",
                    "Answered",
                    "Deferred",
                    "Skipped",
                    "Resolved"
                  ]
                },
                "answer": {
                  "type": "string",
                  "minLength": 1
                }
              },
              "required": [
                "text",
                "priority",
                "status"
              ],
              "additionalProperties": false
            }
          },
          "tasks": {
            "maxItems": 500,
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "text": {
                  "type": "string",
                  "maxLength": 4000
                },
                "done": {
                  "type": "boolean"
                }
              },
              "required": [
                "text",
                "done"
              ],
              "additionalProperties": false
            }
          },
          "versions": {
            "maxItems": 150,
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "items": {
                  "maxItems": 500,
                  "type": "array",
                  "items": {
                    "type": "object",
                    "properties": {
                      "id": {
                        "type": "string",
                        "format": "uuid",
                        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
                      },
                      "text": {
                        "type": "string",
                        "maxLength": 4000
                      },
                      "category": {
                        "type": "string",
                        "enum": [
                          "Objective",
                          "Scope",
                          "Features",
                          "Constraints",
                          "Dependencies",
                          "Content",
                          "Timeline",
                          "Budget",
                          "Responsibilities",
                          "Acceptance criteria",
                          "Exclusions"
                        ]
                      },
                      "source": {
                        "type": "integer",
                        "minimum": 0,
                        "maximum": 9007199254740991
                      },
                      "manual": {
                        "type": "boolean"
                      },
                      "quote": {
                        "type": "string",
                        "maxLength": 65536
                      },
                      "status": {
                        "type": "string",
                        "enum": [
                          "Proposed",
                          "Unclear",
                          "Accepted",
                          "Rejected"
                        ]
                      },
                      "client": {
                        "type": "boolean"
                      },
                      "developer": {
                        "type": "boolean"
                      },
                      "block": {
                        "type": "boolean"
                      },
                      "needs": {
                        "maxItems": 100,
                        "type": "array",
                        "items": {
                          "type": "string",
                          "format": "uuid",
                          "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
                        }
                      }
                    },
                    "required": [
                      "id",
                      "text",
                      "category",
                      "source",
                      "quote",
                      "status",
                      "client",
                      "developer",
                      "block"
                    ],
                    "additionalProperties": false
                  }
                },
                "notes": {
                  "type": "string",
                  "maxLength": 100000
                },
                "date": {
                  "type": "string",
                  "format": "date-time",
                  "pattern": "^(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))T(?:(?:[01]\\d|2[0-3]):[0-5]\\d:[0-5]\\d(?:\\.\\d+)?(?:Z))$"
                }
              },
              "required": [
                "items",
                "notes",
                "date"
              ],
              "additionalProperties": false
            }
          }
        },
        "required": [
          "items",
          "notes",
          "date",
          "id",
          "name",
          "mode",
          "sources",
          "questions",
          "tasks",
          "versions"
        ],
        "additionalProperties": false
      }
    },
    "required": [
      "id",
      "project"
    ],
    "additionalProperties": false
  },
  "save": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "project": {
        "type": "object",
        "properties": {
          "items": {
            "maxItems": 500,
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "id": {
                  "type": "string",
                  "format": "uuid",
                  "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
                },
                "text": {
                  "type": "string",
                  "maxLength": 4000
                },
                "category": {
                  "type": "string",
                  "enum": [
                    "Objective",
                    "Scope",
                    "Features",
                    "Constraints",
                    "Dependencies",
                    "Content",
                    "Timeline",
                    "Budget",
                    "Responsibilities",
                    "Acceptance criteria",
                    "Exclusions"
                  ]
                },
                "source": {
                  "type": "integer",
                  "minimum": 0,
                  "maximum": 9007199254740991
                },
                "manual": {
                  "type": "boolean"
                },
                "quote": {
                  "type": "string",
                  "maxLength": 65536
                },
                "status": {
                  "type": "string",
                  "enum": [
                    "Proposed",
                    "Unclear",
                    "Accepted",
                    "Rejected"
                  ]
                },
                "client": {
                  "type": "boolean"
                },
                "developer": {
                  "type": "boolean"
                },
                "block": {
                  "type": "boolean"
                },
                "needs": {
                  "maxItems": 100,
                  "type": "array",
                  "items": {
                    "type": "string",
                    "format": "uuid",
                    "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
                  }
                }
              },
              "required": [
                "id",
                "text",
                "category",
                "source",
                "quote",
                "status",
                "client",
                "developer",
                "block"
              ],
              "additionalProperties": false
            }
          },
          "notes": {
            "type": "string",
            "maxLength": 100000
          },
          "date": {
            "type": "string",
            "format": "date-time",
            "pattern": "^(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))T(?:(?:[01]\\d|2[0-3]):[0-5]\\d:[0-5]\\d(?:\\.\\d+)?(?:Z))$"
          },
          "id": {
            "type": "string",
            "format": "uuid",
            "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
          },
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 120
          },
          "mode": {
            "type": "string",
            "enum": [
              "Client",
              "Developer"
            ]
          },
          "sources": {
            "minItems": 1,
            "maxItems": 500,
            "type": "array",
            "items": {
              "type": "string",
              "maxLength": 150000
            }
          },
          "questions": {
            "maxItems": 500,
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "text": {
                  "type": "string",
                  "maxLength": 4000
                },
                "priority": {
                  "type": "integer",
                  "minimum": 1,
                  "maximum": 3
                },
                "status": {
                  "type": "string",
                  "enum": [
                    "Open",
                    "Answered",
                    "Deferred",
                    "Skipped",
                    "Resolved"
                  ]
                },
                "answer": {
                  "type": "string",
                  "minLength": 1
                }
              },
              "required": [
                "text",
                "priority",
                "status"
              ],
              "additionalProperties": false
            }
          },
          "tasks": {
            "maxItems": 500,
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "text": {
                  "type": "string",
                  "maxLength": 4000
                },
                "done": {
                  "type": "boolean"
                }
              },
              "required": [
                "text",
                "done"
              ],
              "additionalProperties": false
            }
          },
          "versions": {
            "maxItems": 150,
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "items": {
                  "maxItems": 500,
                  "type": "array",
                  "items": {
                    "type": "object",
                    "properties": {
                      "id": {
                        "type": "string",
                        "format": "uuid",
                        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
                      },
                      "text": {
                        "type": "string",
                        "maxLength": 4000
                      },
                      "category": {
                        "type": "string",
                        "enum": [
                          "Objective",
                          "Scope",
                          "Features",
                          "Constraints",
                          "Dependencies",
                          "Content",
                          "Timeline",
                          "Budget",
                          "Responsibilities",
                          "Acceptance criteria",
                          "Exclusions"
                        ]
                      },
                      "source": {
                        "type": "integer",
                        "minimum": 0,
                        "maximum": 9007199254740991
                      },
                      "manual": {
                        "type": "boolean"
                      },
                      "quote": {
                        "type": "string",
                        "maxLength": 65536
                      },
                      "status": {
                        "type": "string",
                        "enum": [
                          "Proposed",
                          "Unclear",
                          "Accepted",
                          "Rejected"
                        ]
                      },
                      "client": {
                        "type": "boolean"
                      },
                      "developer": {
                        "type": "boolean"
                      },
                      "block": {
                        "type": "boolean"
                      },
                      "needs": {
                        "maxItems": 100,
                        "type": "array",
                        "items": {
                          "type": "string",
                          "format": "uuid",
                          "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
                        }
                      }
                    },
                    "required": [
                      "id",
                      "text",
                      "category",
                      "source",
                      "quote",
                      "status",
                      "client",
                      "developer",
                      "block"
                    ],
                    "additionalProperties": false
                  }
                },
                "notes": {
                  "type": "string",
                  "maxLength": 100000
                },
                "date": {
                  "type": "string",
                  "format": "date-time",
                  "pattern": "^(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))T(?:(?:[01]\\d|2[0-3]):[0-5]\\d:[0-5]\\d(?:\\.\\d+)?(?:Z))$"
                }
              },
              "required": [
                "items",
                "notes",
                "date"
              ],
              "additionalProperties": false
            }
          }
        },
        "required": [
          "items",
          "notes",
          "date",
          "id",
          "name",
          "mode",
          "sources",
          "questions",
          "tasks",
          "versions"
        ],
        "additionalProperties": false
      },
      "filename": {
        "type": "string",
        "pattern": "^[a-zA-Z0-9_-][a-zA-Z0-9_ .-]{0,90}\\.txt$"
      }
    },
    "required": [
      "id",
      "revision",
      "project"
    ],
    "additionalProperties": false
  },
  "delete": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      }
    },
    "required": [
      "id",
      "revision"
    ],
    "additionalProperties": false
  },
  "archive": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "archived": {
        "type": "boolean"
      }
    },
    "required": [
      "id",
      "revision",
      "archived"
    ],
    "additionalProperties": false
  },
  "invite": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "role": {
        "type": "string",
        "enum": [
          "developer",
          "client",
          "reviewer",
          "reader"
        ]
      }
    },
    "required": [
      "id",
      "role"
    ],
    "additionalProperties": false
  },
  "join": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "token": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      }
    },
    "required": [
      "token"
    ],
    "additionalProperties": false
  },
  "remove": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "target": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      }
    },
    "required": [
      "id",
      "target"
    ],
    "additionalProperties": false
  },
  "revoke": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "target": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      }
    },
    "required": [
      "id",
      "target"
    ],
    "additionalProperties": false
  },
  "role": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "target": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "role": {
        "type": "string",
        "enum": [
          "developer",
          "client",
          "reviewer",
          "reader"
        ]
      }
    },
    "required": [
      "id",
      "target",
      "role"
    ],
    "additionalProperties": false
  },
  "approve": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "n": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "side": {
        "type": "string",
        "enum": [
          "client",
          "developer"
        ]
      }
    },
    "required": [
      "id",
      "revision",
      "n",
      "side"
    ],
    "additionalProperties": false
  },
  "restore": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "n": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      }
    },
    "required": [
      "id",
      "revision",
      "n"
    ],
    "additionalProperties": false
  },
  "review": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "category": {
        "type": "string",
        "enum": [
          "Objective",
          "Scope",
          "Features",
          "Constraints",
          "Dependencies",
          "Content",
          "Timeline",
          "Budget",
          "Responsibilities",
          "Acceptance criteria",
          "Exclusions"
        ]
      },
      "decision": {
        "type": "string",
        "enum": [
          "Pending",
          "Reviewed",
          "Blocked",
          "Not applicable"
        ]
      }
    },
    "required": [
      "id",
      "revision",
      "category",
      "decision"
    ],
    "additionalProperties": false
  },
  "propose": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "text": {
        "type": "string",
        "maxLength": 4000
      }
    },
    "required": [
      "id",
      "text"
    ],
    "additionalProperties": false
  },
  "decide": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "target": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "status": {
        "type": "string",
        "enum": [
          "Accepted",
          "Rejected"
        ]
      }
    },
    "required": [
      "id",
      "revision",
      "target",
      "status"
    ],
    "additionalProperties": false
  }
}$schema$::jsonb)->op;
begin
 if spec is null or b is null or octet_length(b::text)>1048576 then raise exception 'invalid';end if;
 if extensions.jsonb_matches_schema(spec::json,b) is not true then raise exception 'invalid';end if;
 return br.core(op,b);
end $$;
revoke all on function br.dispatch(text,jsonb) from public,anon,authenticated;
grant usage on schema br to authenticated;
grant execute on function br.dispatch(text,jsonb) to authenticated;
create function public.br_command(op text,b jsonb) returns jsonb
language sql security invoker set search_path=pg_catalog,pg_temp as $$
 select br.dispatch(op,b)
$$;
revoke all on function public.br_command(text,jsonb) from public,anon,authenticated;
grant execute on function public.br_command(text,jsonb) to authenticated;
