import { assert } from "chai";
import { config } from "../package.json";

describe("startup", function () {
  it("initializes the plugin", function () {
    assert.isTrue(Zotero[config.addonInstance]?.data.initialized);
  });

  it("adds the PDF processing button to a new Zotero 11 library tab", async function () {
    const win = Zotero.getMainWindow();
    const pane = win.ZoteroPane as typeof win.ZoteroPane & {
      newLibraryTab?: () => void;
      libraryView?: {
        loaded: boolean;
        tabID: string;
        getElement(id: string): Element;
      };
    };
    if (!pane.newLibraryTab) this.skip();

    const initial = pane.libraryView;
    pane.newLibraryTab();
    try {
      // The window hook runs before Zotero creates the tab's library view.
      for (let attempt = 0; attempt < 40; attempt++) {
        const view = pane.libraryView;
        if (view?.loaded && view !== initial) {
          const toolbar = view.getElement("zotero-items-toolbar");
          assert.lengthOf(
            toolbar.querySelectorAll(".seerai-process-all-btn"),
            1,
          );
          return;
        }
        await Zotero.Promise.delay(50);
      }
      assert.fail("The new library tab never finished loading");
    } finally {
      if (pane.libraryView && pane.libraryView !== initial) {
        win.Zotero_Tabs.close(pane.libraryView.tabID);
      }
    }
  });
});
