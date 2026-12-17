import React, { useState, useMemo, useEffect } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import ContentWrapper from "../../../components/contentWrapper/ContentWrapper";
import SwitchTabs from "../../../components/switchTabs/SwitchTabs";
import Carousel from "../../../components/carousel/Carousel";

const PersonalShelf = () => {
  const { favorites = [], watchLater = [] } = useSelector(
    (state) => state.user || {},
  );

  const tabs = useMemo(() => {
    const list = [];
    if (watchLater.length > 0) list.push("Watch Later");
    if (favorites.length > 0) list.push("Favorites");
    return list;
  }, [watchLater.length, favorites.length]);

  const [activeTab, setActiveTab] = useState(
    watchLater.length > 0 ? "Watch Later" : "Favorites",
  );

  useEffect(() => {
    if (tabs.length > 0 && !tabs.includes(activeTab)) {
      setActiveTab(tabs[0]);
    }
  }, [tabs, activeTab]);

  if (tabs.length === 0) return null;

  const currentTab = tabs.includes(activeTab) ? activeTab : tabs[0];
  const currentData = currentTab === "Watch Later" ? watchLater : favorites;

  return (
    <div className="carouselSection personalShelfSection">
      <ContentWrapper>
        <div className="titleWithButton">
          <span className="carouselTitle">Your Personal Shelf</span>
          <Link to="/profile" className="browseAllBtn">
            Open My Profile
          </Link>
        </div>
        {tabs.length > 1 && (
          <SwitchTabs
            key={tabs.join(",")}
            data={tabs}
            onTabChange={(tab) => setActiveTab(tab)}
          />
        )}
      </ContentWrapper>
      <Carousel data={currentData} loading={false} endpoint="movie" />
    </div>
  );
};

export default PersonalShelf;
