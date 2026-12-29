
import { useEffect, useState } from "react";
import { Save } from "lucide-react";

import {
  getCountries,
  getStatesOfCountry,
  getCountryTimezones,
} from "@countrystatecity/countries-browser";

import { useAppDispatch, useAppSelector } from "../../app/hooks";
import {
  getSettingsThunk,
  updateSettingsThunk,
} from "../../features/settings/settingsSlice";

import "./SettingsPage.css";
import BackButton from "../../components/BackButton";

function SettingsPage() {
  const dispatch = useAppDispatch();

  const currentUser = useAppSelector(
    (state) => state.auth.currentUser,
  );

  const settings = useAppSelector((state) =>
    currentUser
      ? state.settings.settingsByUserId[currentUser.id]
      : undefined,
  );

  const isLoading = useAppSelector(
    (state) => state.settings.isLoading,
  );

  // const settingsError = useAppSelector(
  //   (state) => state.settings.error,
  // );

  // Country, state and timezone data from the package.
  const [countries, setCountries] = useState<
    Awaited<ReturnType<typeof getCountries>>
  >([]);

  const [states, setStates] = useState<
    Awaited<ReturnType<typeof getStatesOfCountry>>
  >([]);

  const [timezones, setTimezones] = useState<string[]>([]);

  const [selectedCountry, setSelectedCountry] = useState("IN");
  const [selectedState, setSelectedState] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");

  const [skipHolidays, setSkipHolidays] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  // Load countries and the user's saved settings.
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setDataLoading(true);
        setDataError("");

        const countryData = await getCountries();

        setCountries(countryData);

        if (currentUser) {
          await dispatch(
            getSettingsThunk(currentUser.id),
          ).unwrap();
        }
      } catch {
        setDataError(
          "Unable to load country data or settings. Please try again.",
        );
      } finally {
        setDataLoading(false);
      }
    };

    loadInitialData();
  }, [dispatch, currentUser?.id]);

  // Fill the form using saved settings.
  useEffect(() => {
    if (settings) {
      setSelectedCountry(settings.countryCode);
      setSelectedState(settings.stateCode ?? "");
      setTimezone(settings.timeZone);
      setSkipHolidays(settings.skipHolidays);
      setTheme(settings.theme);
    }
  }, [settings]);

  // Load states and timezones whenever the country changes.
  useEffect(() => {
    if (!selectedCountry) {
      setStates([]);
      setTimezones([]);
      return;
    }

    const loadCountryData = async () => {
      try {
        const [stateData, timezoneData] = await Promise.all([
          getStatesOfCountry(selectedCountry),
          getCountryTimezones(selectedCountry),
        ]);

        setStates(stateData);
        setTimezones(timezoneData);

        // Keep the saved timezone if it belongs to this country.
        // Otherwise select the first available timezone.
        setTimezone((currentTimezone) =>
          timezoneData.includes(currentTimezone)
            ? currentTimezone
            : timezoneData[0] ?? "",
        );
      } catch {
        setDataError("Unable to load state and timezone data.");
      }
    };

    loadCountryData();
  }, [selectedCountry]);

  // Save settings to the backend.
  const handleSave = async () => {
    if (!currentUser) {
      return;
    }

    setSaveMessage("");

    const country = countries.find(
      (item) => item.iso2 === selectedCountry,
    );

    const state = states.find(
      (item) => item.iso2 === selectedState,
    );

    if (!country) {
      setSaveMessage("Please select a valid country.");
      return;
    }

    if (!timezone) {
      setSaveMessage("Please select a timezone.");
      return;
    }

    try {
      await dispatch(
        updateSettingsThunk({
          userId: currentUser.id,
          settings: {
            country: country.name,
            countryCode: country.iso2,
            state: state?.name ?? null,
            stateCode: state?.iso2 ?? null,
            timeZone: timezone,
            skipHolidays,
            theme,
          },
        }),
      ).unwrap();

      setSaveMessage("Settings saved successfully.");
    } catch (error) {
      setSaveMessage(
        typeof error === "string"
          ? error
          : "Unable to save settings. Please try again.",
      );
    }
  };

  if (dataLoading) {
    return (
      <div className="page">
        <h1>Settings</h1>
        <p>Loading settings...</p>
      </div>
    );
  }

  if (dataError && countries.length === 0) {
    return (
      <div className="page">
        <BackButton
  fallbackPath="/dashboard"
/>
        <h1>Settings</h1>
        <p className="form-error">{dataError}</p>

        <button
          type="button"
          className="secondary-button"
          onClick={() => window.location.reload()}
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p>
            Manage your location and application preferences.
          </p>
        </div>
      </div>

      <div className="settings-list">
        <section className="settings-card settings-card-column">
          <div className="settings-content">
            <h2>Location</h2>
            <p>
              Used to determine which public holidays should be skipped.
            </p>
          </div>

          <div className="settings-fields">
            <div className="form-group">
              <label htmlFor="settings-country">Country</label>

              <select
                id="settings-country"
                value={selectedCountry}
                onChange={(event) => {
                  setSelectedCountry(event.target.value);
                  setSelectedState("");
                  setTimezone("");
                  setSaveMessage("");
                }}
              >
                {countries.map((country) => (
                  <option
                    key={country.iso2}
                    value={country.iso2}
                  >
                    {country.emoji} {country.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="settings-state">
                State / Region
              </label>

              <select
                id="settings-state"
                value={selectedState}
                onChange={(event) =>
                  setSelectedState(event.target.value)
                }
                disabled={states.length === 0}
              >
                <option value="">
                  {states.length === 0
                    ? "No states available"
                    : "Select state / region"}
                </option>

                {states.map((state) => (
                  <option
                    key={state.id}
                    value={state.iso2}
                  >
                    {state.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="settings-card settings-card-column">
          <div className="settings-content">
            <h2>Timezone</h2>
            <p>
              Used when calculating the scheduled sending time.
            </p>
          </div>

          <div className="settings-fields">
            <div className="form-group">
              <label htmlFor="settings-timezone">
                Timezone
              </label>

              <select
                id="settings-timezone"
                value={timezone}
                onChange={(event) =>
                  setTimezone(event.target.value)
                }
                disabled={timezones.length === 0}
              >
                <option value="">Select timezone</option>

                {timezones.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="settings-card">
          <div className="settings-content">
            <h2>Holiday Handling</h2>
            <p>
              Skip sending messages on configured public holidays.
            </p>
          </div>

          <label className="settings-toggle">
            <input
              type="checkbox"
              checked={skipHolidays}
              onChange={(event) =>
                setSkipHolidays(event.target.checked)
              }
            />

            <span>
              {skipHolidays ? "Enabled" : "Disabled"}
            </span>
          </label>
        </section>

        <section className="settings-card">
          <div className="settings-content">
            <h2>Theme</h2>
            <p>Choose the appearance of the application.</p>
          </div>

          <select
            className="settings-select"
            value={theme}
            onChange={(event) =>
              setTheme(
                event.target.value as "light" | "dark",
              )
            }
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </section>

        {dataError && (
          <p className="form-error">{dataError}</p>
        )}

        {saveMessage && (
          <p className="form-error">{saveMessage}</p>
        )}

        <div className="settings-save">
          <button
            type="button"
            className="primary-button"
            onClick={handleSave}
            disabled={
              isLoading ||
              !selectedCountry ||
              !timezone
            }
          >
            <Save size={17} />
            {isLoading ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;
