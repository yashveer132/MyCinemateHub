import React from "react";

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        console.error("Application ErrorBoundary caught:", error, errorInfo);
    }

    handleReload = () => {
        this.setState({ hasError: false });
        window.location.href = "/";
    };

    render() {
        if (this.state.hasError) {
            return (
                <div
                    style={{
                        minHeight: "70vh",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "40px 20px",
                        textAlign: "center",
                        color: "#ffffff",
                        backgroundColor: "#04152d",
                    }}
                >
                    <h2 style={{ fontSize: "24px", marginBottom: "12px" }}>
                        Something went wrong
                    </h2>
                    <p
                        style={{
                            color: "rgba(255, 255, 255, 0.7)",
                            maxWidth: "460px",
                            marginBottom: "24px",
                            lineHeight: 1.5,
                        }}
                    >
                        We ran into an unexpected error while rendering this page.
                    </p>
                    <button
                        onClick={this.handleReload}
                        style={{
                            padding: "10px 24px",
                            borderRadius: "8px",
                            border: "none",
                            background: "linear-gradient(98.37deg, #f89e00 0.99%, #da2f68 100%)",
                            color: "#ffffff",
                            fontWeight: 600,
                            cursor: "pointer",
                            fontSize: "15px",
                        }}
                    >
                        Back to Home
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
