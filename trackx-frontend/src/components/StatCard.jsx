
function StatCard({
                      title,
                      value,
                      icon: Icon,
                      color,
                      description
                  }) {

    return (

        <div className="stat-card">

            <div className="stat-card-top">

                <span className="stat-title">
                     {title} TEST
                </span>

                <div className={`stat-icon ${color}`}>
                    <Icon size={24} />
                </div>

            </div>

            <h2 className="stat-value">
                {value}
            </h2>

            <p className="stat-description">
                {description}
            </p>

        </div>
    );
}

export default StatCard;
