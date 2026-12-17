import Mousetrap from "mousetrap";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { DiscardModal } from "../components/changeset/discard_modal.tsx";
import { Tags } from "../components/changeset/tags.tsx";
import { Verify } from "../components/changeset/verify.tsx";
import { Navbar } from "../components/navbar.tsx";
import {
  OPEN_IN_ID,
  OPEN_IN_OSM,
  VERIFY_BAD,
  VERIFY_CLEAR,
  VERIFY_GOOD,
} from "../config/bindings.ts";
import { osmUrl } from "../config/constants.ts";
import { useDiscardRevert } from "../query/hooks/useDiscardRevert.ts";
import { useMarkHarmful } from "../query/hooks/useMarkHarmful.ts";
import { useAuthStore } from "../stores/authStore.ts";
import { isMobile } from "../utils/isMobile.ts";

interface NavbarChangesetProps {
  changesetId: number;
  currentChangeset: any;
  username?: string;
  camera?: any;
}

// EDATOS-5816: build the iD edit URL on the OWN OSM instance (osmUrl), optionally centered on the
// changeset via the #map hash. Replaces the old hard-coded openstreetmap.org "Open with" links.
function buildEditUrl(camera?: any) {
  let hash = "";
  if (camera?.center) {
    const { lng, lat } = camera.center;
    // iD/Rapid zoom is off by one from MapLibre (see open_in.tsx).
    hash = `#map=${camera.zoom + 1}/${lat}/${lng}`;
  }
  return `${osmUrl}/edit?editor=id${hash}`;
}

const editButtonClasses =
  "mx3 btn btn--s border border--1 border--darken5 border--darken25-on-hover round bg-darken10 bg-darken5-on-hover color-gray transition";

export function NavbarChangeset({
  changesetId,
  currentChangeset,
  username,
  camera,
}: NavbarChangesetProps) {
  const token = useAuthStore((state) => state.token);
  const markHarmfulMutation = useMarkHarmful();
  const discardMutation = useDiscardRevert();
  const [discardOpen, setDiscardOpen] = useState(false);

  const handleMarkHarmful = useCallback(
    (harmful: boolean | -1) => {
      if (!token) {
        toast.error("You must be logged in to mark changesets");
        return;
      }
      if (!username) {
        toast.error("Username not available");
        return;
      }

      markHarmfulMutation.mutate({
        changesetId,
        harmful,
        username,
      });
    },
    [username, changesetId, markHarmfulMutation, token],
  );

  // EDATOS-5816: marking a changeset as bad now reverts its edits, so it goes through a
  // confirmation modal instead of mutating immediately.
  const openDiscard = useCallback(() => {
    if (!token) {
      toast.error("You must be logged in to mark changesets");
      return;
    }
    if (!username) {
      toast.error("Username not available");
      return;
    }
    setDiscardOpen(true);
  }, [token, username]);

  const confirmDiscard = useCallback(() => {
    if (!username) return;
    discardMutation.mutate(
      { changesetId, username },
      { onSettled: () => setDiscardOpen(false) },
    );
  }, [changesetId, username, discardMutation]);

  useEffect(() => {
    if (!currentChangeset) return;

    const shortcuts = [
      {
        bindings: VERIFY_BAD.bindings,
        handler: openDiscard,
      },
      {
        bindings: VERIFY_CLEAR.bindings,
        handler: () => handleMarkHarmful(-1),
      },
      {
        bindings: VERIFY_GOOD.bindings,
        handler: () => handleMarkHarmful(false),
      },
      {
        bindings: OPEN_IN_ID.bindings,
        handler: () => {
          const coordinates = currentChangeset.geometry?.coordinates?.[0]?.[0];
          // GeoJSON coordinates are [lng, lat]; #map expects zoom/lat/lng.
          const hash = coordinates
            ? `#map=15/${coordinates[1]}/${coordinates[0]}`
            : "";
          window.open(`${osmUrl}/edit?editor=id${hash}`, "_blank");
        },
      },
      {
        bindings: OPEN_IN_OSM.bindings,
        handler: () => {
          window.open(`${osmUrl}/changeset/${changesetId}`, "_blank");
        },
      },
    ];

    for (const shortcut of shortcuts) {
      Mousetrap.bind(shortcut.bindings, (e) => {
        e.preventDefault();
        shortcut.handler();
      });
    }

    return () => {
      for (const shortcut of shortcuts) {
        Mousetrap.unbind(shortcut.bindings);
      }
    };
  }, [currentChangeset, changesetId, handleMarkHarmful, openDiscard]);

  const handleVerify = (arr: Array<any>) => {
    if (arr.length !== 1) return;
    const value = arr[0].value;
    if (value === true) {
      // Bad -> discard + revert (with confirmation).
      openDiscard();
    } else {
      // Good.
      handleMarkHarmful(value);
    }
  };

  const handleVerifyClear = () => {
    handleMarkHarmful(-1);
  };

  const mobile = isMobile();

  return (
    <>
      <Navbar
        className={`bg-gray-faint color-gray border-b border--gray-light border--1 ${
          mobile ? "" : "px30"
        }`}
        title={
          <div
            className={`flex-parent flex-parent--row flex-parent--wrap ${
              mobile ? "align-items--center" : ""
            }`}
          >
            {mobile && (
              <Link
                to={{
                  search: window.location.search,
                  pathname: "/",
                }}
                style={mobile ? { fontSize: "1.4em" } : { fontSize: "1.7em" }}
                className="color-gray mr3"
              >
                <button
                  style={{ fontSize: mobile && "1.1em" }}
                  className="btn btn--s border border--1 border--darken5 border--darken25-on-hover round bg-darken10 bg-darken5-on-hover color-gray transition pt0 pb6 pl6 pr6 mr2"
                >
                  ☰
                </button>{" "}
              </Link>
            )}
            {!mobile && (
              <div className="txt-l color-gray--dark">
                <strong>Changeset:</strong> {changesetId}
                <span className="mr6">
                  <span
                    className="txt--s pl6 pointer"
                    onClick={() =>
                      navigator.clipboard.writeText(window.location.href)
                    }
                    title="Copy OSMCha Changeset URL"
                  >
                    <svg className="icon icon--s mt-neg3 ml3 inline-block align-middle bg-gray-faint color-darken25 color-darken50-on-hover transition">
                      <use xlinkHref="#icon-link" />
                    </svg>
                  </span>
                  <a
                    href={`${osmUrl}/changeset/${changesetId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="See on OSM"
                  >
                    <svg className="icon icon--s mt-neg3 ml3 inline-block align-middle bg-gray-faint color-darken25 color-darken50-on-hover transition">
                      <use xlinkHref="#icon-share" />
                    </svg>
                  </a>
                </span>
              </div>
            )}
            {mobile && (
              <span className="txt-m color-gray--dark mr6">{changesetId}</span>
            )}
            {/* EDATOS-5816: the "Open with" editor selector is replaced by a single Edit button
                that opens iD on the OWN OSM instance. */}
            <a
              href={buildEditUrl(camera)}
              target="_blank"
              rel="noopener noreferrer"
              title="Edit in iD"
              className={editButtonClasses}
            >
              Edit
            </a>
          </div>
        }
        buttonsClassName="flex-parent"
        buttons={
          currentChangeset && (
            <>
              {currentChangeset.properties?.check_user && (
                <Tags
                  changesetId={changesetId}
                  currentChangeset={currentChangeset}
                  disabled={false}
                />
              )}
              <Verify
                changeset={currentChangeset}
                onChange={handleVerify}
                onClear={handleVerifyClear}
                checkUser={currentChangeset.properties?.check_user}
                options={[
                  {
                    value: false,
                    label: "Good",
                  },
                  {
                    value: true,
                    label: "Bad",
                  },
                ]}
              />
            </>
          )
        }
      />
      <DiscardModal
        open={discardOpen}
        changesetId={changesetId}
        working={discardMutation.isPending}
        onConfirm={confirmDiscard}
        onCancel={() => setDiscardOpen(false)}
      />
    </>
  );
}
