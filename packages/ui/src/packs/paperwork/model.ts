import type { PackModel } from "../../catalog";

/** Paperwork's data model: a flat's private register, deadlines and reviewed receipts. */
export const model = {
  pack: "paperwork",
  roles: {
    resident: {
      name: "Resident",
      purpose: "Files household records, tracks renewals and checks receipts.",
      identity: "resident",
    },
  },
  types: {
    resident: {
      name: "Resident",
      plural: "Residents",
      title: "name",
      count: 1,
      fields: {
        name: {
          kind: "text",
          label: "Name",
          required: true,
          max: 24,
          names: "person",
          sample: { pool: ["Anna Ruiz"] },
        },
      },
    },
    document: {
      name: "Document",
      plural: "Documents",
      title: "title",
      count: 3,
      fields: {
        title: {
          kind: "text",
          label: "Document",
          required: true,
          max: 32,
          names: "thing",
          sample: { pool: ["Previous parking permit", "Contents policy", "Storage agreement"] },
        },
        owner: { kind: "ref", label: "Owner", required: true, entity: "resident" },
        issuer: {
          kind: "text",
          label: "Issuer",
          required: true,
          max: 24,
          names: "thing",
          sample: { pool: ["Riverside Council", "Harbour Mutual", "Cedar Storage"], with: "title" },
        },
        kind: {
          kind: "enum",
          label: "Kind",
          required: true,
          values: [
            { value: "certificate", label: "Certificate" },
            { value: "insurance", label: "Insurance" },
            { value: "contract", label: "Contract" },
          ],
          final: [],
        },
        issued: {
          kind: "date",
          label: "Issued",
          required: true,
          sample: { days: [-370, -175], values: [-370, -350, -175], with: "title" },
        },
        expires: {
          kind: "date",
          label: "Expires",
          required: true,
          sample: { days: [365, 365], after: "issued" },
        },
        folder: {
          kind: "text",
          label: "Folder",
          required: true,
          max: 24,
          names: "words",
          sample: { pool: ["Permits", "Insurance", "Agreements"], with: "title" },
        },
        tag: {
          kind: "text",
          label: "Tag",
          required: true,
          max: 16,
          names: "words",
          sample: { pool: ["parking", "contents", "storage"], with: "title" },
        },
      },
    },
    renewal: {
      name: "Renewal",
      plural: "Renewals",
      title: "title",
      count: 2,
      fields: {
        document: {
          kind: "ref",
          label: "Document",
          required: true,
          entity: "document",
          sample: { counts: [1, 1] },
        },
        title: {
          kind: "text",
          label: "Renewal",
          required: true,
          max: 32,
          names: "words",
          sample: { pool: ["Renew parking permit", "Review contents cover"] },
        },
        notice: {
          kind: "date",
          label: "Notice deadline",
          required: true,
          sample: { days: [-12, 8], values: [-12, 8], with: "title" },
        },
        complete: {
          kind: "date",
          label: "Completed on",
          required: false,
          gaps: 2,
          sample: { days: [-14, -14] },
        },
        reminder: {
          kind: "date",
          label: "Remind on",
          required: false,
          sample: { days: [-7, -7], after: "notice" },
        },
      },
    },
    receipt: {
      name: "Receipt",
      plural: "Receipts",
      title: "payee",
      count: 3,
      fields: {
        payee: {
          kind: "text",
          label: "Payee",
          required: true,
          max: 32,
          names: "thing",
          sample: { pool: ["Cedar Locksmith", "Bright Home Electrical", "Wheelhouse Cycles"] },
        },
        date: {
          kind: "date",
          label: "Purchased on",
          required: true,
          sample: { days: [-12, -2], values: [-12, -6, -2], with: "payee" },
        },
        amount: {
          kind: "money",
          label: "Amount",
          required: true,
          min: 0,
          max: 10000000,
          sample: { min: 4500, max: 12995, values: [4500, 8790, 12995], with: "payee" },
        },
        category: {
          kind: "text",
          label: "Category",
          required: true,
          max: 16,
          names: "words",
          sample: { pool: ["Repairs", "Appliances", "Bike equipment"], with: "payee" },
        },
        tag: {
          kind: "text",
          label: "Tag",
          required: true,
          max: 16,
          names: "words",
          sample: { pool: ["spare keys", "warranty", "bike lock"], with: "payee" },
        },
        reviewed: {
          kind: "boolean",
          label: "Reviewed",
          required: true,
          sample: { pool: [true, true, false] },
        },
      },
    },
  },
  jobs: {
    remove_document: { name: "Remove document record", role: "resident", op: "delete", on: "document" },
    mark_complete: {
      name: "Record or clear completion",
      role: "resident",
      op: "update",
      on: "renewal",
      sets: ["complete"],
    },
    remind: { name: "Set a reminder", role: "resident", op: "update", on: "renewal", sets: ["reminder"] },
    remove_renewal: { name: "Remove renewal", role: "resident", op: "delete", on: "renewal" },
    review: {
      name: "Mark receipt reviewed or unreviewed",
      role: "resident",
      op: "update",
      on: "receipt",
      sets: ["reviewed"],
    },
    remove_receipt: { name: "Remove receipt record", role: "resident", op: "delete", on: "receipt" },
  },
  uses: [
    {
      component: "Documents",
      roles: ["resident"],
      shows: "list",
      type: "document",
      props: {
        fromRecords: { fixed: true, why: "these records list documents but do not attach or share files" },
        docs: {
          rows: "document",
          cells: {
            title: "title",
            kind: "kind",
            owner: "owner.name",
            issuer: "issuer",
            issued: "issued",
            expires: "expires",
            folder: "folder",
            tags: { one: "tag" },
            goto: { goto: "document" },
          },
        },
      },
      actions: {
        "root.press": { open: true },
        "remove.press": { job: "remove_document" },
        "share.press": { hidden: "the register has record detail links but no attached files" },
      },
    },
    {
      component: "Renewals",
      roles: ["resident"],
      shows: "list",
      type: "renewal",
      props: {
        items: {
          rows: "renewal",
          cells: {
            title: "title",
            for: "document.issuer",
            due: "document.expires",
            notice_by: "notice",
            completed_on: "complete",
            goto: { goto: "renewal" },
          },
        },
      },
      actions: {
        "root.press": { open: true },
        "done.check": { job: "mark_complete" },
        "remind.press": { job: "remind" },
        "remove.press": { job: "remove_renewal" },
      },
    },
    {
      component: "Receipts",
      roles: ["resident"],
      shows: "list",
      type: "receipt",
      props: {
        items: {
          rows: "receipt",
          order: "date",
          cells: {
            payee: "payee",
            date: "date",
            amount: "amount",
            category: "category",
            reviewed: "reviewed",
            tags: { one: "tag" },
            goto: { goto: "receipt" },
          },
        },
      },
      actions: {
        "root.press": { open: true },
        "reviewed.check": { job: "review" },
        "remove.press": { job: "remove_receipt" },
      },
    },
  ],
  leaves: {
    TaxYear:
      "Evidence counts and receipt totals come from host paperwork_evidence, matched to the period, tags and usable local files. Requirement props alone cannot show filing progress.",
    Signature:
      "The reviewed document version, private captured mark and saved signed copy are host record data. The required private attachment is not a photo or a graph file field.",
    ScanBatch:
      "Page rows require private file handles, not just preview photos. Scan and retake return host-owned pages, and Save assembles them into a host-owned local PDF.",
    FormFiller:
      "Preview and Save need a host document handle and write a separate local copy. The required private attachment and kind-dependent field values are not graph sources.",
  },
} satisfies PackModel;
