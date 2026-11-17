import { diffArrays } from "diff";
import { useEffect, useState } from "react";
import thumbsDown from "../assets/thumbs-down.svg";
import { withBasePath } from "../config/base_path.ts";
import { osmUrl } from "../config/constants.ts";
import { useAuth } from "../hooks/useAuth.ts";
import { flagFeature, unflagFeature } from "../network/changeset.ts";
import { Button } from "./button.tsx";
import { TagValue } from "./tag_value.tsx";

interface ElementInfoProps {
  changeset: any;
  changesetId: number;
  action: any;
  setHighlight: (type: string, id: number, isHighlighted: boolean) => void;
}

/*
 * Displays info about an element that was created/modified/deleted.
 * Shown when an element is selected on the changeset map.
 */
function ElementInfo({
  changeset,
  changesetId,
  action,
  setHighlight,
}: ElementInfoProps) {
  const { token } = useAuth();
  const id = action.new.type + "/" + action.new.id;

  if (!changeset) {
    return null;
  }

  let actionPhrase: string;

  if (action.type === "create") {
    actionPhrase = "created";
  } else if (action.type === "modify") {
    // NOTE: adiffs sometimes contain 'modify' actions that are actually no-ops;
    // in this case the old and new versions are the same
    actionPhrase =
      action.old.version === action.new.version ? "not changed" : "modified";
  } else if (action.type === "delete") {
    actionPhrase = "deleted";
  } else {
    actionPhrase = "unknown action";
  }

  return (
    <div className="element-info">
      <h2>
        <a href={`${osmUrl}/${id}`} target="_blank" rel="noopener noreferrer">
          {id}
        </a>
        {" was "}
        {actionPhrase}
      </h2>
      <menu>
        <HistoryButton id={id} />
        <OpenInButton id={id} />
        <FlagButton
          changeset={changeset}
          changesetId={changesetId}
          featureId={id}
          token={token}
        />
      </menu>
      <MetadataTable changesetId={changesetId} action={action} />
      <hr />
      <TagsTable action={action} />
      {action.new.type === "relation" && (
        <>
          <hr />
          <RelationMembersTable action={action} setHighlight={setHighlight} />
        </>
      )}
    </div>
  );
}

export default ElementInfo;

const menuButtonClasses =
  "mx3 btn btn--s border border--1 border--darken5 border--darken25-on-hover round bg-darken10 bg-darken5-on-hover color-gray transition";

// EDATOS-5816: the element "History" selector is replaced by a single button that always points
// to the element history on the OWN OSM instance (osmUrl), instead of the public OSM / external
// history viewers.
function HistoryButton({ id }: { id: string }) {
  return (
    <a
      href={`${osmUrl}/${id}/history`}
      target="_blank"
      rel="noopener noreferrer"
      title="View element history on OSM"
      className={menuButtonClasses}
    >
      History
    </a>
  );
}

// EDATOS-5816: the element "Open in" selector is replaced by a single "Edit" button that opens the
// element in the iD editor of the OWN OSM instance (osmUrl).
function OpenInButton({ id }: { id: string }) {
  return (
    <a
      href={`${osmUrl}/edit?editor=id&${id.replace("/", "=")}`}
      target="_blank"
      rel="noopener noreferrer"
      title="Edit element in iD"
      className={menuButtonClasses}
    >
      Edit
    </a>
  );
}

function FlagButton({
  changeset,
  changesetId,
  featureId,
  token,
}: {
  changeset: any;
  changesetId: number;
  featureId: string;
  token: string | null;
}) {
  const [flagged, setFlagged] = useState(false);

  useEffect(() => {
    const reviewedFeatures = changeset?.properties?.reviewed_features || [];
    const isFlagged =
      reviewedFeatures.find(
        (e: any) => e.id === featureId.replace("/", "-"),
      ) !== undefined;
    setFlagged(isFlagged);
  }, [changeset, featureId]);

  const handleClick = async () => {
    if (!token) return;
    if (flagged) {
      unflagFeature(changesetId, featureId);
    } else {
      flagFeature(changesetId, featureId);
    }
    setFlagged(!flagged);
  };

  if (flagged) {
    return (
      <Button onClick={handleClick}>
        <img
          src={thumbsDown}
          alt=""
          className="icon inline-block align-middle mr6"
        />
        {"Flagged (click to remove)"}
      </Button>
    );
  } else {
    return <Button onClick={handleClick}>Add to flagged</Button>;
  }
}

function MetadataTable({
  changesetId,
  action,
}: {
  changesetId: number;
  action: any;
}) {
  const showPrevious =
    action.type === "delete" ||
    (action.type === "modify" && action.old.version !== action.new.version);

  const elements = showPrevious ? [action.old, action.new] : [action.new];

  return (
    <table className="metadata-table">
      <thead>
        <tr>
          <th />
          {showPrevious && <th>Previous</th>}
          <th>Current</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>version</td>
          {elements.map((element) => (
            <td key={element.version}>{element.version}</td>
          ))}
        </tr>
        <tr>
          <td>timestamp</td>
          {elements.map((element) => (
            <td key={element.version}>{element.timestamp}</td>
          ))}
        </tr>
        <tr>
          <td>changeset</td>
          {elements.map((element) => {
            if (element.changeset !== changesetId) {
              return (
                <td key={element.version}>
                  <a href={withBasePath(`/changesets/${element.changeset}`)}>
                    {element.changeset}
                  </a>
                </td>
              );
            } else {
              return <td key={element.version}>{element.changeset}</td>;
            }
          })}
        </tr>
        <tr>
          <td>uid</td>
          {elements.map((element) => (
            <td key={element.version}>{element.uid}</td>
          ))}
        </tr>
        <tr>
          <td>username</td>
          {elements.map((element) => (
            <td key={element.version}>
              <a href={`${osmUrl}/user/${element.user}`}>{element.user}</a>
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

function TagsTable({ action }: { action: any }) {
  let allKeys: string[];

  if (action.type === "create") {
    allKeys = Object.keys(action.new.tags);
  } else {
    allKeys = [
      ...new Set([
        ...Object.keys(action.old.tags),
        ...Object.keys(action.new.tags),
      ]),
    ];
  }

  allKeys = allKeys.sort();

  if (allKeys.length === 0) {
    return <span>No tags</span>;
  }

  return (
    <table className="tag-table">
      <thead>
        <tr>
          <th>Tag</th>
          <th>Value</th>
        </tr>
      </thead>
      <tbody>
        {allKeys.map((key) => {
          const oldval = action.old ? action.old.tags[key] : undefined;
          const newval = action.new ? action.new.tags[key] : undefined;
          if (oldval === newval) {
            return (
              <tr key={key}>
                <td>
                  <span dir="auto">{key}</span>
                </td>
                <td>
                  <span dir="auto">
                    <TagValue k={key} v={newval} />
                  </span>
                </td>
              </tr>
            );
          } else if (oldval === undefined) {
            return (
              <tr key={key} className="create">
                <td>
                  <span dir="auto">{key}</span>
                </td>
                <td>
                  <span dir="auto">
                    <TagValue k={key} v={newval} />
                  </span>
                </td>
              </tr>
            );
          } else if (newval === undefined) {
            return (
              <tr key={key} className="delete">
                <td>
                  <span dir="auto">{key}</span>
                </td>
                <td>
                  <span dir="auto">
                    <TagValue k={key} v={oldval} />
                  </span>
                </td>
              </tr>
            );
          } else {
            return (
              <tr key={key} className="modify">
                <td>
                  <span dir="auto">{key}</span>
                </td>
                <td>
                  <del dir="auto">
                    <TagValue k={key} v={oldval} />
                  </del>
                  {" → "}
                  <ins dir="auto">
                    <TagValue k={key} v={newval} />
                  </ins>
                </td>
              </tr>
            );
          }
        })}
      </tbody>
    </table>
  );
}

function RelationMembersTable({
  action,
  setHighlight,
}: {
  action: any;
  setHighlight: (type: string, id: number, isHighlighted: boolean) => void;
}) {
  const oldMemberIds: string[] =
    action.old?.members.map((m: any) => `${m.type}/${m.ref}`) ?? [];
  const newMemberIds: string[] =
    action.new?.members.map((m: any) => `${m.type}/${m.ref}`) ?? [];

  const diff = diffArrays(oldMemberIds, newMemberIds, {
    oneChangePerToken: true,
  });

  return (
    <table className="member-table">
      <thead>
        <tr>
          <th>Member</th>
          <th>Role</th>
        </tr>
      </thead>
      <tbody>
        {diff.map(({ value }) => {
          const id = value[0];
          const [type, ref] = id.split("/");
          const oldMember = action.old?.members.find(
            (m: any) => m.type === type && m.ref === +ref,
          );
          const newMember = action.new?.members.find(
            (m: any) => m.type === type && m.ref === +ref,
          );
          const oldrole = oldMember?.role;
          const newrole = newMember?.role;

          const onMouseEnter = () => setHighlight(type, +ref, true);
          const onMouseLeave = () => setHighlight(type, +ref, false);
          const interactions = { onMouseEnter, onMouseLeave };

          if (oldrole === newrole) {
            return (
              <tr key={id} {...interactions}>
                <td>{id}</td>
                <td>
                  <span dir="auto">{newrole}</span>
                </td>
              </tr>
            );
          } else if (oldrole === undefined) {
            return (
              <tr key={id} className="create" {...interactions}>
                <td>{id}</td>
                <td>
                  <span dir="auto">{newrole}</span>
                </td>
              </tr>
            );
          } else if (newrole === undefined) {
            return (
              <tr key={id} className="delete" {...interactions}>
                <td>{id}</td>
                <td>
                  <span dir="auto">{oldrole}</span>
                </td>
              </tr>
            );
          } else {
            return (
              <tr key={id} className="modify" {...interactions}>
                <td>{id}</td>
                <td>
                  <del dir="auto">{oldrole}</del>
                  {" → "}
                  <ins dir="auto">{newrole}</ins>
                </td>
              </tr>
            );
          }
        })}
      </tbody>
    </table>
  );
}
