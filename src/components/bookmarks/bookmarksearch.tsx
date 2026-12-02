import type { FunctionalComponent } from "preact";
import { SearchInput } from "@/components/bookmarks/search/searchinput";
import { SearchResults } from "@/components/bookmarks/search/searchResult";
import { useBookmarkSearch } from "@/hooks/useBookmarkSearch";
import { trackEvent } from "@/service/analytics/analytics";

interface BookmarkSearchProps {
  placeholder?: string;
}

export const BookmarkSearch: FunctionalComponent<BookmarkSearchProps> = ({
  placeholder,
}) => {
  const {
    searchQuery,
    setSearchQuery,
    searchResults,
    setIsSearchFocused,
    showResults,
  } = useBookmarkSearch();

  const handleResultClick = (bookmark: any) => {
    trackEvent("used_search");
    // Handle bookmark selection
    chrome.windows.getCurrent((window) => {
      if (window.incognito === bookmark.incognito) {
        chrome.tabs.create({
          url: bookmark.url,
          windowId: window.id,
        });
      } else {
        chrome.windows.create({
          url: bookmark.url,
          incognito: bookmark.incognito,
        });
      }
    });

    // Clear search and close results
    setSearchQuery("");
    setIsSearchFocused(false);
  };

  const handleBlur = () => {
    // Delay blur to allow click on results
    setTimeout(() => {
      setIsSearchFocused(false);
    }, 150);
  };

  return (
    <div className="relative ">
      <SearchInput
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onFocus={() => setIsSearchFocused(true)}
        onBlur={handleBlur}
        placeholder={placeholder}
      />

      <SearchResults
        results={searchResults}
        isVisible={showResults}
        onResultClick={handleResultClick}
        searchQuery={searchQuery}
      />
    </div>
  );
};
