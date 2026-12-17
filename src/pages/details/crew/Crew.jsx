import React, { useMemo, useRef } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  BsFillArrowLeftCircleFill,
  BsFillArrowRightCircleFill,
} from "react-icons/bs";

import "../cast/style.scss";

import ContentWrapper from "../../../components/contentWrapper/ContentWrapper";
import Img from "../../../components/lazyLoadImage/Img";
import avatar from "../../../assets/avatar.png";
import useCarouselScroll from "../../../hooks/useCarouselScroll";

const CREW_ROLE_CONFIG = [
  { match: (j) => j === "director", label: "Director", priority: 1 },
  { match: (j) => j === "producer", label: "Producer", priority: 2 },
  {
    match: (j) => j === "executive producer",
    label: "Executive Producer",
    priority: 3,
  },
  { match: (j) => j === "writer", label: "Writer", priority: 4 },
  {
    match: (j) => j === "screenplay" || j === "story",
    label: "Screenplay Writer",
    priority: 5,
  },
  {
    match: (j) =>
      j === "original music composer" || j === "music" || j === "composer",
    label: "Music Director",
    priority: 6,
  },
  {
    match: (j) => j === "director of photography",
    label: "Cinematographer",
    priority: 7,
  },
  { match: (j) => j === "editor", label: "Editor", priority: 8 },
  {
    match: (j) => j === "production design",
    label: "Production Designer",
    priority: 9,
  },
  {
    match: (j) => j === "costume design",
    label: "Costume Designer",
    priority: 10,
  },
];

const Crew = ({ data, loading }) => {
  const { url } = useSelector((state) => state.home);
  const navigate = useNavigate();
  const carouselContainer = useRef();

  const keyCrew = useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) return [];
    const byPerson = new Map();

    data.forEach((member) => {
      const jobLower = (member.job || "").toLowerCase();
      const matched = CREW_ROLE_CONFIG.find((r) => r.match(jobLower));
      if (!matched) return;

      const existing = byPerson.get(member.id);
      if (existing) {
        if (!existing.roles.includes(matched.label)) {
          existing.roles.push(matched.label);
        }
        if (matched.priority < existing.priority) {
          existing.priority = matched.priority;
        }
        if (!existing.profile_path && member.profile_path) {
          existing.profile_path = member.profile_path;
        }
      } else {
        byPerson.set(member.id, {
          id: member.id,
          name: member.name,
          profile_path: member.profile_path,
          roles: [matched.label],
          priority: matched.priority,
        });
      }
    });

    const sorted = Array.from(byPerson.values())
      .sort((a, b) => a.priority - b.priority)
      .slice(0, 20);

    if (sorted.length > 0) return sorted;

    const fallbackMap = new Map();
    data.forEach((member) => {
      if (!fallbackMap.has(member.id)) {
        fallbackMap.set(member.id, {
          id: member.id,
          name: member.name,
          profile_path: member.profile_path,
          roles: [member.job || member.department || "Crew"],
        });
      }
    });
    return Array.from(fallbackMap.values()).slice(0, 15);
  }, [data]);

  const { showLeftArrow, showRightArrow } = useCarouselScroll(
    carouselContainer,
    [keyCrew, loading],
  );

  const navigation = (dir) => {
    const container = carouselContainer.current;
    if (!container) return;

    const scrollAmount =
      dir === "left"
        ? container.scrollLeft - (container.offsetWidth + 20)
        : container.scrollLeft + (container.offsetWidth + 20);

    container.scrollTo({
      left: scrollAmount,
      behavior: "smooth",
    });
  };

  if (!loading && keyCrew.length === 0) {
    return null;
  }

  const skeleton = () => (
    <div className="skItem">
      <div className="circle skeleton"></div>
      <div className="row skeleton"></div>
      <div className="row2 skeleton"></div>
    </div>
  );

  return (
    <div className="castSection">
      <ContentWrapper>
        <div className="sectionHeading">Crew</div>
        {!loading ? (
          <>
            {showLeftArrow && (
              <BsFillArrowLeftCircleFill
                className="carouselLeftNav arrow"
                onClick={() => navigation("left")}
              />
            )}
            {showRightArrow && (
              <BsFillArrowRightCircleFill
                className="carouselRighttNav arrow"
                onClick={() => navigation("right")}
              />
            )}
            <div className="listItems" ref={carouselContainer}>
              {keyCrew.map((member) => {
                const imgUrl = member.profile_path && url?.profile
                  ? url.profile + member.profile_path
                  : avatar;
                return (
                  <div
                    key={member.id}
                    className="listItem"
                    onClick={() => navigate(`/person/${member.id}`)}
                  >
                    <div className="profileImg">
                      <Img src={imgUrl} />
                    </div>
                    <div className="name">{member.name}</div>
                    <div className="character">{member.roles.join(" • ")}</div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="castSkeleton">
            {skeleton()}
            {skeleton()}
            {skeleton()}
            {skeleton()}
            {skeleton()}
            {skeleton()}
          </div>
        )}
      </ContentWrapper>
    </div>
  );
};

export default Crew;
