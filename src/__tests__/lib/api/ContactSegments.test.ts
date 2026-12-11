import axios from "axios";

import ContactSegmentsBaseAPI from "../../../lib/api/ContactSegments";

describe("lib/api/ContactSegments: ", () => {
  const accountId = 100;
  const contactSegmentsAPI = new ContactSegmentsBaseAPI(axios, accountId);

  describe("class ContactSegmentsBaseAPI(): ", () => {
    describe("init: ", () => {
      it("initializes with all necessary params.", () => {
        expect(contactSegmentsAPI).toHaveProperty("getList");
        expect(contactSegmentsAPI).toHaveProperty("get");
        expect(contactSegmentsAPI).toHaveProperty("create");
        expect(contactSegmentsAPI).toHaveProperty("update");
        expect(contactSegmentsAPI).toHaveProperty("delete");
      });
    });
  });
});
